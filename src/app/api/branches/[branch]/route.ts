import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import { getBranchBySlug, getDb, toPublicBranch } from "@/lib/db";
import { isValidBranchSlug } from "@/lib/utils";

const updateBranchSchema = z.object({
  name_th: z.string().min(2).max(160).optional(),
  name_en: z.string().min(2).max(160).optional(),
  short_name: z.string().min(2).max(100).optional(),
  tagline: z.string().max(300).optional(),
  description: z.string().max(1500).optional(),
  phone: z.string().max(100).optional(),
  address: z.string().max(400).optional(),
  service_area: z.string().max(500).optional(),
  opening_hours: z.string().max(200).optional(),
  facebook_url: z.string().max(300).optional(),
  google_maps_url: z.string().max(500).optional(),
  line_oa_id: z.string().max(100).optional(),
  line_oa_url: z.string().max(300).optional(),
  line_channel_access_token: z.string().max(500).optional(),
  line_target_id: z.string().max(200).optional(),
  telegram_bot_token: z.string().max(300).optional(),
  telegram_chat_id: z.string().max(200).optional(),
  accent_color: z.string().max(30).optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ branch: string }> }
) {
  const { branch } = await context.params;
  if (!isValidBranchSlug(branch)) {
    return NextResponse.json({ error: "ไม่พบสาขาที่ระบุ" }, { status: 404 });
  }
  const record = getBranchBySlug(branch);
  if (!record) {
    return NextResponse.json({ error: "ไม่พบข้อมูลสาขา" }, { status: 404 });
  }

  const includeSecrets = req.nextUrl.searchParams.get("admin") === "1";
  if (includeSecrets) {
    const session = await getAdminSession();
    if (!canAccessBranch(session, branch)) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์เข้าถึง" }, { status: 401 });
    }
    return NextResponse.json({ branch: record });
  }

  return NextResponse.json({ branch: toPublicBranch(record) });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ branch: string }> }
) {
  const { branch } = await context.params;
  if (!isValidBranchSlug(branch)) {
    return NextResponse.json({ error: "ไม่พบสาขาที่ระบุ" }, { status: 404 });
  }

  const session = await getAdminSession();
  if (!canAccessBranch(session, branch)) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบผู้ดูแลสาขาก่อนแก้ไขข้อมูล" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateBranchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ข้อมูลไม่ถูกต้อง", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const entries = Object.entries(data).filter(([, v]) => v !== undefined);
    if (entries.length === 0) {
      return NextResponse.json({ error: "ไม่มีข้อมูลที่เปลี่ยนแปลง" }, { status: 400 });
    }

    const db = getDb();
    const sets = entries.map(([col]) => `${col} = ?`);
    sets.push("updated_at = ?");
    const values = [...entries.map(([, v]) => v), new Date().toISOString(), branch];

    db.prepare(`UPDATE branches SET ${sets.join(", ")} WHERE slug = ?`).run(
      ...(values as (string | number)[])
    );

    const updated = getBranchBySlug(branch);
    return NextResponse.json({ branch: updated, message: "บันทึกการตั้งค่าสาขาสำเร็จ" });
  } catch (error) {
    console.error("PATCH /api/branches/[branch] error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการบันทึกข้อมูลสาขา" },
      { status: 500 }
    );
  }
}

