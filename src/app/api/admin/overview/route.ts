import { NextRequest, NextResponse } from "next/server";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import {
  getBranchBySlug,
  listAppointments,
  listBatteries,
  listLoginLogs,
  listNotificationLogs,
  listSafeAdmins,
} from "@/lib/db";
import { isValidBranchSlug } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const branchParam = req.nextUrl.searchParams.get("branch");
  if (!branchParam || !isValidBranchSlug(branchParam)) {
    return NextResponse.json({ error: "กรุณาระบุสาขาที่ถูกต้อง" }, { status: 400 });
  }

  const session = await getAdminSession();
  if (!canAccessBranch(session, branchParam)) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแลสาขา" }, { status: 401 });
  }

  const branch = getBranchBySlug(branchParam);
  const batteries = listBatteries(branchParam, true);
  const appointments = listAppointments(branchParam);
  const loginLogs = listLoginLogs(
    session?.role === "super_admin" ? "all" : branchParam,
    80
  );
  const notificationLogs = listNotificationLogs(branchParam, 80);
  const admins = session?.role === "super_admin" ? listSafeAdmins() : [];

  const today = new Date().toISOString().slice(0, 10);
  const stats = {
    totalAppointments: appointments.length,
    pendingAppointments: appointments.filter((a) => a.status === "pending").length,
    todayAppointments: appointments.filter((a) => a.appointment_date === today).length,
    completedAppointments: appointments.filter((a) => a.status === "completed").length,
    activeBatteries: batteries.filter((b) => b.is_active === 1).length,
    lowStockBatteries: batteries.filter((b) => b.stock_qty <= 5).length,
    recentFailedLogins: loginLogs.filter((l) => l.status === "failed").length,
    sentNotifications: notificationLogs.filter((n) => n.status === "sent").length,
  };

  return NextResponse.json({
    session,
    branch,
    stats,
    batteries,
    appointments,
    loginLogs,
    notificationLogs,
    admins,
  });
}

