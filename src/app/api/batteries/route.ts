import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import { getDb, listBatteries } from "@/lib/db";
import { isValidBranchSlug } from "@/lib/utils";

const createBatterySchema = z.object({
  branch_slug: z.enum(["surat", "nawamin"]),
  sku: z.string().min(2).max(60),
  brand: z.string().min(1).max(80),
  model_name: z.string().min(2).max(120),
  battery_type: z.enum(["SMF", "EFB", "AGM", "DIN", "JIS", "Hybrid"]),
  voltage: z.coerce.number().min(6).max(48).default(12),
  capacity_ah: z.coerce.number().int().min(20).max(250),
  cca: z.coerce.number().int().min(150).max(1800),
  terminal_type: z.string().min(1).max(80),
  dimensions_mm: z.string().min(2).max(80),
  warranty_months: z.coerce.number().int().min(1).max(60).default(12),
  compatible_cars: z.string().min(2).max(400),
  price_thb: z.coerce.number().int().min(500).max(100000),
  trade_in_discount_thb: z.coerce.number().int().min(0).max(5000).default(400),
  stock_qty: z.coerce.number().int().min(0).max(9999).default(10),
  is_featured: z.coerce.number().int().min(0).max(1).default(0),
  is_active: z.coerce.number().int().min(0).max(1).default(1),
  case_color: z.string().max(30).default("#18181b"),
  top_color: z.string().max(30).default("#f59e0b"),
  description: z.string().max(1000).default(""),
});

export async function GET(req: NextRequest) {
  const branchParam = req.nextUrl.searchParams.get("branch");
  const includeInactive = req.nextUrl.searchParams.get("includeInactive") === "1";

  let allowInactive = false;
  if (includeInactive) {
    const session = await getAdminSession();
    allowInactive = Boolean(session);
  }

  if (branchParam) {
    if (!isValidBranchSlug(branchParam)) {
      return NextResponse.json({ error: "สาขาไม่ถูกต้อง" }, { status: 400 });
    }
    return NextResponse.json({
      batteries: listBatteries(branchParam, allowInactive),
    });
  }

  return NextResponse.json({
    batteries: listBatteries(undefined, allowInactive),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createBatterySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ข้อมูลแบตเตอรี่ไม่ถูกต้อง", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const session = await getAdminSession();
    if (!canAccessBranch(session, parsed.data.branch_slug)) {
      return NextResponse.json(
        { error: "ไม่มีสิทธิ์เพิ่มสินค้าในสาขานี้" },
        { status: 401 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO batteries (
          branch_slug, sku, brand, model_name, battery_type, voltage, capacity_ah,
          cca, terminal_type, dimensions_mm, warranty_months, compatible_cars,
          price_thb, trade_in_discount_thb, stock_qty, is_featured, is_active,
          case_color, top_color, description, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.branch_slug,
        d.sku,
        d.brand,
        d.model_name,
        d.battery_type,
        d.voltage,
        d.capacity_ah,
        d.cca,
        d.terminal_type,
        d.dimensions_mm,
        d.warranty_months,
        d.compatible_cars,
        d.price_thb,
        d.trade_in_discount_thb,
        d.stock_qty,
        d.is_featured,
        d.is_active,
        d.case_color,
        d.top_color,
        d.description,
        now
      );

    const created = db
      .prepare("SELECT * FROM batteries WHERE id = ?")
      .get(Number(result.lastInsertRowid));

    return NextResponse.json({ battery: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/batteries error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถเพิ่มรายการแบตเตอรี่ได้" },
      { status: 500 }
    );
  }
}

