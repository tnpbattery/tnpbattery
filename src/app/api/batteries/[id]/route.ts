import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import { getBatteryById, getDb } from "@/lib/db";

const updateBatterySchema = z.object({
  sku: z.string().min(2).max(60).optional(),
  brand: z.string().min(1).max(80).optional(),
  model_name: z.string().min(2).max(120).optional(),
  battery_type: z.enum(["SMF", "EFB", "AGM", "DIN", "JIS", "Hybrid"]).optional(),
  voltage: z.coerce.number().min(6).max(48).optional(),
  capacity_ah: z.coerce.number().int().min(20).max(250).optional(),
  cca: z.coerce.number().int().min(150).max(1800).optional(),
  terminal_type: z.string().min(1).max(80).optional(),
  dimensions_mm: z.string().min(2).max(80).optional(),
  warranty_months: z.coerce.number().int().min(1).max(60).optional(),
  compatible_cars: z.string().min(2).max(400).optional(),
  price_thb: z.coerce.number().int().min(500).max(100000).optional(),
  trade_in_discount_thb: z.coerce.number().int().min(0).max(5000).optional(),
  stock_qty: z.coerce.number().int().min(0).max(9999).optional(),
  is_featured: z.coerce.number().int().min(0).max(1).optional(),
  is_active: z.coerce.number().int().min(0).max(1).optional(),
  case_color: z.string().max(30).optional(),
  top_color: z.string().max(30).optional(),
  description: z.string().max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "รหัสสินค้าไม่ถูกต้อง" }, { status: 400 });
  }

  const existing = getBatteryById(numId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบรายการแบตเตอรี่" }, { status: 404 });
  }

  const session = await getAdminSession();
  if (!canAccessBranch(session, existing.branch_slug)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์แก้ไขสินค้านี้" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateBatterySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ข้อมูลไม่ถูกต้อง", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const entries = Object.entries(parsed.data).filter(([, v]) => v !== undefined);
    if (entries.length === 0) {
      return NextResponse.json({ error: "ไม่มีฟิลด์ที่จะอัปเดต" }, { status: 400 });
    }

    const db = getDb();
    const sets = [...entries.map(([k]) => `${k} = ?`), "updated_at = ?"];
    const values = [...entries.map(([, v]) => v), new Date().toISOString(), numId];

    db.prepare(`UPDATE batteries SET ${sets.join(", ")} WHERE id = ?`).run(
      ...(values as (string | number)[])
    );

    const updated = getBatteryById(numId);
    return NextResponse.json({ battery: updated });
  } catch (error) {
    console.error("PATCH /api/batteries/[id] error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการอัปเดตแบตเตอรี่" },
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
    return NextResponse.json({ error: "รหัสสินค้าไม่ถูกต้อง" }, { status: 400 });
  }

  const existing = getBatteryById(numId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบรายการแบตเตอรี่" }, { status: 404 });
  }

  const session = await getAdminSession();
  if (!canAccessBranch(session, existing.branch_slug)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์ลบสินค้านี้" }, { status: 401 });
  }

  const db = getDb();
  db.prepare("DELETE FROM batteries WHERE id = ?").run(numId);
  return NextResponse.json({ deleted: true, id: numId });
}

