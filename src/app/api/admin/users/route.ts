import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { getDb, listSafeAdmins } from "@/lib/db";

const createAdminSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, "ชื่อผู้ใช้ต้องเป็นตัวอักษรภาษาอังกฤษ ตัวเลข หรือ ._- เท่านั้น"),
  password: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร").max(120),
  display_name: z.string().min(2).max(100),
  branch_slug: z.enum(["all", "surat", "nawamin"]),
  role: z.enum(["super_admin", "branch_admin"]),
});

const changePasswordSchema = z.object({
  id: z.coerce.number().int().positive(),
  new_password: z.string().min(6).max(120).optional(),
  is_active: z.coerce.number().int().min(0).max(1).optional(),
  display_name: z.string().min(2).max(100).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "ต้องเป็น Super Admin เท่านั้น" }, { status: 403 });
  }
  return NextResponse.json({ admins: listSafeAdmins() });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "ต้องเป็น Super Admin เท่านั้น" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ข้อมูลผู้ดูแลระบบไม่ถูกต้อง", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    db.prepare(
      `INSERT INTO admin_users (username, password_hash, display_name, branch_slug, role, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?)`
    ).run(
      d.username.trim(),
      hashPassword(d.password),
      d.display_name.trim(),
      d.branch_slug,
      d.role,
      new Date().toISOString()
    );

    return NextResponse.json({ admins: listSafeAdmins() }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("UNIQUE")) {
      return NextResponse.json({ error: "ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว" }, { status: 409 });
    }
    return NextResponse.json({ error: "ไม่สามารถสร้างผู้ดูแลระบบได้" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ข้อมูลไม่ถูกต้อง", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (session.role !== "super_admin" && session.uid !== d.id) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์แก้ไขบัญชีอื่น" }, { status: 403 });
    }

    const db = getDb();
    if (d.new_password) {
      db.prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?").run(
        hashPassword(d.new_password),
        d.id
      );
    }
    if (d.display_name) {
      db.prepare("UPDATE admin_users SET display_name = ? WHERE id = ?").run(
        d.display_name,
        d.id
      );
    }
    if (d.is_active !== undefined && session.role === "super_admin") {
      if (d.id === session.uid && d.is_active === 0) {
        return NextResponse.json(
          { error: "ไม่สามารถปิดการใช้งานบัญชีที่กำลังล็อกอินอยู่ได้" },
          { status: 400 }
        );
      }
      db.prepare("UPDATE admin_users SET is_active = ? WHERE id = ?").run(
        d.is_active,
        d.id
      );
    }

    return NextResponse.json({
      ok: true,
      admins: session.role === "super_admin" ? listSafeAdmins() : undefined,
    });
  } catch (error) {
    console.error("PATCH /api/admin/users error:", error);
    return NextResponse.json({ error: "ไม่สามารถอัปเดตบัญชีได้" }, { status: 500 });
  }
}

