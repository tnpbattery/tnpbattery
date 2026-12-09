import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { getAdminByUsername, getDb, recordLoginLog } from "@/lib/db";
import { resolveClientPublicIp } from "@/lib/ip";

const loginSchema = z.object({
  branch: z.enum(["surat", "nawamin"]),
  username: z.string().min(1, "กรุณากรอกชื่อผู้ใช้").max(60),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน").max(120),
  clientPublicIp: z.string().max(64).optional(),
});

export async function POST(req: NextRequest) {
  let branchForLog = "unknown";
  let usernameForLog = "";
  const userAgent = req.headers.get("user-agent") ?? "";

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน" },
        { status: 400 }
      );
    }

    const { branch, username, password, clientPublicIp } = parsed.data;
    branchForLog = branch;
    usernameForLog = username.trim();

    const resolvedIp = await resolveClientPublicIp(req, clientPublicIp);
    const admin = getAdminByUsername(usernameForLog);

    if (!admin || !admin.is_active) {
      recordLoginLog({
        branch_slug: branch,
        username: usernameForLog,
        status: "failed",
        failure_reason: "user_not_found_or_inactive",
        public_ip: resolvedIp.publicIp,
        forwarded_ip: resolvedIp.forwardedIp,
        remote_ip: resolvedIp.remoteIp,
        ip_source: resolvedIp.source,
        geo_hint: resolvedIp.geoHint,
        user_agent: userAgent,
      });
      return NextResponse.json(
        { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" },
        { status: 401 }
      );
    }

    const passwordValid = verifyPassword(password, admin.password_hash);
    if (!passwordValid) {
      recordLoginLog({
        branch_slug: branch,
        username: usernameForLog,
        status: "failed",
        failure_reason: "invalid_password",
        public_ip: resolvedIp.publicIp,
        forwarded_ip: resolvedIp.forwardedIp,
        remote_ip: resolvedIp.remoteIp,
        ip_source: resolvedIp.source,
        geo_hint: resolvedIp.geoHint,
        user_agent: userAgent,
      });
      return NextResponse.json(
        { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" },
        { status: 401 }
      );
    }

    if (admin.branch_slug !== "all" && admin.branch_slug !== branch) {
      recordLoginLog({
        branch_slug: branch,
        username: usernameForLog,
        status: "failed",
        failure_reason: `branch_denied_allowed_${admin.branch_slug}`,
        public_ip: resolvedIp.publicIp,
        forwarded_ip: resolvedIp.forwardedIp,
        remote_ip: resolvedIp.remoteIp,
        ip_source: resolvedIp.source,
        geo_hint: resolvedIp.geoHint,
        user_agent: userAgent,
      });
      return NextResponse.json(
        { error: "บัญชีนี้ไม่มีสิทธิ์เข้าสู่ระบบของสาขานี้" },
        { status: 403 }
      );
    }

    const db = getDb();
    db.prepare("UPDATE admin_users SET last_login_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      admin.id
    );

    recordLoginLog({
      branch_slug: branch,
      username: admin.username,
      status: "success",
      failure_reason: "",
      public_ip: resolvedIp.publicIp,
      forwarded_ip: resolvedIp.forwardedIp,
      remote_ip: resolvedIp.remoteIp,
      ip_source: resolvedIp.source,
      geo_hint: resolvedIp.geoHint,
      user_agent: userAgent,
    });

    const token = signSessionToken({
      uid: admin.id,
      username: admin.username,
      displayName: admin.display_name,
      role: admin.role,
      allowedBranch: admin.branch_slug,
      activeBranch: branch,
    });

    const response = NextResponse.json({
      ok: true,
      user: {
        id: admin.id,
        username: admin.username,
        displayName: admin.display_name,
        role: admin.role,
        allowedBranch: admin.branch_slug,
        activeBranch: branch,
      },
      recordedIp: {
        publicIp: resolvedIp.publicIp,
        source: resolvedIp.source,
      },
    });

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    try {
      recordLoginLog({
        branch_slug: branchForLog,
        username: usernameForLog,
        status: "failed",
        failure_reason: "internal_error",
        public_ip: "unknown",
        user_agent: userAgent,
      });
    } catch {
      // ignore logging error
    }
    return NextResponse.json(
      { error: "ไม่สามารถเข้าสู่ระบบได้ในขณะนี้" },
      { status: 500 }
    );
  }
}

