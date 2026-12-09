import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import {
  getBatteryById,
  getBranchBySlug,
  getDb,
  listAppointments,
} from "@/lib/db";
import { resolveClientPublicIp } from "@/lib/ip";
import { dispatchAppointmentNotifications } from "@/lib/notifications";
import type { Appointment, BranchSlug } from "@/lib/types";
import { isValidBranchSlug } from "@/lib/utils";

const createAppointmentSchema = z.object({
  branch_slug: z.enum(["surat", "nawamin"]),
  service_type: z.enum(["onsite_delivery", "in_store", "diagnostic_check"]),
  customer_name: z.string().min(2, "กรุณากรอกชื่อ-นามสกุล").max(120),
  customer_phone: z.string().min(8, "กรุณากรอกเบอร์โทรศัพท์ที่ติดต่อได้").max(30),
  customer_line_id: z.string().max(80).optional().default(""),
  car_brand: z.string().min(1, "กรุณาระบุยี่ห้อรถ").max(60),
  car_model: z.string().min(1, "กรุณาระบุรุ่นรถ").max(80),
  car_year: z.string().max(20).optional().default(""),
  license_plate: z.string().max(40).optional().default(""),
  battery_id: z.coerce.number().int().positive().nullable().optional(),
  battery_label: z.string().max(160).optional().default(""),
  appointment_date: z.string().min(8, "กรุณาเลือกวันที่นัดหมาย").max(20),
  appointment_time: z.string().min(3, "กรุณาเลือกเวลานัดหมาย").max(30),
  location_address: z.string().max(400).optional().default(""),
  location_map_url: z.string().max(400).optional().default(""),
  notes: z.string().max(600).optional().default(""),
});

function generateBookingCode(branch: BranchSlug): string {
  const prefix = branch === "surat" ? "TNP-SRT" : "TNP-NWM";
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export async function GET(req: NextRequest) {
  const branchParam = req.nextUrl.searchParams.get("branch");
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแล" }, { status: 401 });
  }

  if (branchParam) {
    if (!isValidBranchSlug(branchParam)) {
      return NextResponse.json({ error: "สาขาไม่ถูกต้อง" }, { status: 400 });
    }
    if (!canAccessBranch(session, branchParam)) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์ดูข้อมูลสาขานี้" }, { status: 403 });
    }
    return NextResponse.json({ appointments: listAppointments(branchParam) });
  }

  if (session.allowedBranch !== "all") {
    return NextResponse.json({
      appointments: listAppointments(session.allowedBranch),
    });
  }

  return NextResponse.json({ appointments: listAppointments() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "กรุณาตรวจสอบข้อมูลการจองให้ครบถ้วน",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const branch = getBranchBySlug(d.branch_slug);
    if (!branch) {
      return NextResponse.json({ error: "ไม่พบข้อมูลสาขา" }, { status: 404 });
    }

    let batteryLabel = d.battery_label?.trim() || "ให้ช่างแนะนำรุ่นที่เหมาะสม";
    let batteryId: number | null = d.battery_id ?? null;

    if (batteryId) {
      const battery = getBatteryById(batteryId);
      if (battery && battery.branch_slug === d.branch_slug) {
        batteryLabel = `${battery.brand} ${battery.model_name} (${battery.capacity_ah}Ah / ${battery.cca}CCA) — ฿${battery.price_thb.toLocaleString()}`;
      } else {
        batteryId = null;
      }
    }

    const resolvedIp = await resolveClientPublicIp(req);
    const bookingCode = generateBookingCode(d.branch_slug);
    const now = new Date().toISOString();
    const db = getDb();

    const insertRes = db
      .prepare(
        `INSERT INTO appointments (
          booking_code, branch_slug, service_type, customer_name, customer_phone,
          customer_line_id, car_brand, car_model, car_year, license_plate,
          battery_id, battery_label, appointment_date, appointment_time,
          location_address, location_map_url, notes, status, admin_notes,
          line_notify_status, telegram_notify_status, client_ip, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', 'pending', 'pending', ?, ?, ?)`
      )
      .run(
        bookingCode,
        d.branch_slug,
        d.service_type,
        d.customer_name.trim(),
        d.customer_phone.trim(),
        d.customer_line_id.trim(),
        d.car_brand.trim(),
        d.car_model.trim(),
        d.car_year.trim(),
        d.license_plate.trim(),
        batteryId,
        batteryLabel,
        d.appointment_date,
        d.appointment_time,
        d.location_address.trim(),
        d.location_map_url.trim(),
        d.notes.trim(),
        resolvedIp.publicIp,
        now,
        now
      );

    const created = db
      .prepare("SELECT * FROM appointments WHERE id = ?")
      .get(Number(insertRes.lastInsertRowid)) as unknown as Appointment;

    const notifications = await dispatchAppointmentNotifications(branch, created);

    const refreshed = db
      .prepare("SELECT * FROM appointments WHERE id = ?")
      .get(created.id) as unknown as Appointment;

    return NextResponse.json(
      {
        appointment: refreshed,
        notifications: {
          line: {
            status: notifications.line.status,
            detail: notifications.line.detail,
          },
          telegram: {
            status: notifications.telegram.status,
            detail: notifications.telegram.detail,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/appointments error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถบันทึกการนัดหมายได้ กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}

