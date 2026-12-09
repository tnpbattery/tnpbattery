import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import { getAppointmentById, getBranchBySlug, getDb } from "@/lib/db";
import { dispatchAppointmentNotifications } from "@/lib/notifications";

const updateAppointmentSchema = z.object({
  status: z
    .enum(["pending", "confirmed", "in_progress", "completed", "cancelled"])
    .optional(),
  admin_notes: z.string().max(1000).optional(),
  resend_notifications: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "รหัสการนัดหมายไม่ถูกต้อง" }, { status: 400 });
  }

  const existing = getAppointmentById(numId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบรายการนัดหมาย" }, { status: 404 });
  }

  const session = await getAdminSession();
  if (!canAccessBranch(session, existing.branch_slug)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์จัดการรายการนี้" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ข้อมูลไม่ถูกต้อง", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    if (parsed.data.status !== undefined || parsed.data.admin_notes !== undefined) {
      db.prepare(
        `UPDATE appointments
         SET status = COALESCE(?, status),
             admin_notes = COALESCE(?, admin_notes),
             updated_at = ?
         WHERE id = ?`
      ).run(
        parsed.data.status ?? null,
        parsed.data.admin_notes ?? null,
        new Date().toISOString(),
        numId
      );
    }

    let notifications = undefined;
    if (parsed.data.resend_notifications) {
      const branch = getBranchBySlug(existing.branch_slug);
      const current = getAppointmentById(numId);
      if (branch && current) {
        notifications = await dispatchAppointmentNotifications(branch, current);
      }
    }

    const updated = getAppointmentById(numId);
    return NextResponse.json({ appointment: updated, notifications });
  } catch (error) {
    console.error("PATCH /api/appointments/[id] error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตรายการนัดหมายได้" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "รหัสไม่ถูกต้อง" }, { status: 400 });
  }

  const existing = getAppointmentById(numId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบรายการนัดหมาย" }, { status: 404 });
  }

  const session = await getAdminSession();
  if (!canAccessBranch(session, existing.branch_slug)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์ลบรายการนี้" }, { status: 401 });
  }

  const db = getDb();
  db.prepare("DELETE FROM appointments WHERE id = ?").run(numId);
  return NextResponse.json({ deleted: true, id: numId });
}

