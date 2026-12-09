import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import { getBranchBySlug } from "@/lib/db";
import {
  sendLineNotification,
  sendTelegramNotification,
} from "@/lib/notifications";

const testSchema = z.object({
  branch: z.enum(["surat", "nawamin"]),
  channel: z.enum(["line_oa", "telegram"]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = testSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
    }

    const session = await getAdminSession();
    if (!canAccessBranch(session, parsed.data.branch)) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์เข้าถึง" }, { status: 401 });
    }

    const branch = getBranchBySlug(parsed.data.branch);
    if (!branch) {
      return NextResponse.json({ error: "ไม่พบสาขา" }, { status: 404 });
    }

    const testMessage = [
      `✅ ทดสอบระบบแจ้งเตือน — ${branch.name_th}`,
      `ผู้ทดสอบ: ${session?.displayName} (${session?.username})`,
      `เวลา: ${new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}`,
      `สถานะ: ระบบเชื่อมต่อพร้อมรับการจองคิวลูกค้าแล้ว`,
    ].join("\n");

    const result =
      parsed.data.channel === "line_oa"
        ? await sendLineNotification(branch, testMessage, null)
        : await sendTelegramNotification(branch, testMessage, null);

    return NextResponse.json({ result });
  } catch (error) {
    console.error("POST /api/admin/test-notification error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดระหว่างทดสอบการแจ้งเตือน" },
      { status: 500 }
    );
  }
}

