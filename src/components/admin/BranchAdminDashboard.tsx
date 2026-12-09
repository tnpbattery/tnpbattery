"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BatteryCharging,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Database,
  ExternalLink,
  Globe,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import { DatabaseStudio } from "@/components/admin/DatabaseStudio";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import type {
  Appointment,
  AppointmentStatus,
  Battery,
  BatteryType,
  Branch,
  BranchSlug,
  LoginLog,
  NotificationLog,
  SafeAdminUser,
  SessionPayload,
} from "@/lib/types";
import {
  appointmentStatusLabel,
  formatTHB,
  formatThaiDateTime,
  serviceTypeLabel,
} from "@/lib/utils";

type AdminTab =
  | "appointments"
  | "batteries"
  | "settings"
  | "security"
  | "database";

interface OverviewData {
  session: SessionPayload;
  branch: Branch;
  stats: {
    totalAppointments: number;
    pendingAppointments: number;
    todayAppointments: number;
    completedAppointments: number;
    activeBatteries: number;
    lowStockBatteries: number;
    recentFailedLogins: number;
    sentNotifications: number;
  };
  batteries: Battery[];
  appointments: Appointment[];
  loginLogs: LoginLog[];
  notificationLogs: NotificationLog[];
  admins: SafeAdminUser[];
}

export function BranchAdminDashboard({ branchSlug }: { branchSlug: BranchSlug }) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("appointments");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Branch settings state
  const [branchForm, setBranchForm] = useState<Partial<Branch>>({});
  const [savingBranch, setSavingBranch] = useState(false);
  const [testingChannel, setTestingChannel] = useState<string | null>(null);

  // New battery form state
  const [showAddBattery, setShowAddBattery] = useState(false);
  const [newBattery, setNewBattery] = useState({
    sku: "",
    brand: "GS Battery",
    model_name: "",
    battery_type: "SMF" as BatteryType,
    voltage: 12,
    capacity_ah: 65,
    cca: 580,
    terminal_type: "ขั้วซ้าย (L)",
    dimensions_mm: "232 x 173 x 225",
    warranty_months: 12,
    compatible_cars: "",
    price_thb: 2890,
    trade_in_discount_thb: 400,
    stock_qty: 10,
    is_featured: 0,
    case_color: "#18181b",
    top_color: "#f59e0b",
    description: "",
  });

  // New admin user state
  const [newAdmin, setNewAdmin] = useState({
    username: "",
    password: "",
    display_name: "",
    branch_slug: branchSlug as "all" | BranchSlug,
    role: "branch_admin" as "super_admin" | "branch_admin",
  });
  const [myNewPassword, setMyNewPassword] = useState("");

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/overview?branch=${branchSlug}`, {
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        router.push(`/${branchSlug}/login`);
        return;
      }
      const json = (await res.json()) as OverviewData;
      setData(json);
      setBranchForm(json.branch);
    } catch {
      showToast("err", "ไม่สามารถโหลดข้อมูลแดชบอร์ดได้");
    } finally {
      setLoading(false);
    }
  }, [branchSlug, router]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(`/${branchSlug}/login`);
    router.refresh();
  };

  const handleUpdateAppointment = async (
    id: number,
    updates: {
      status?: AppointmentStatus;
      admin_notes?: string;
      resend_notifications?: boolean;
    }
  ) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast("err", json.error || "อัปเดตคิวไม่สำเร็จ");
      return;
    }
    showToast(
      "ok",
      updates.resend_notifications
        ? "ส่งแจ้งเตือน LINE OA & Telegram ซ้ำเรียบร้อย"
        : "อัปเดตสถานะการนัดหมายสำเร็จ"
    );
    await fetchOverview();
  };

  const handleDeleteAppointment = async (id: number) => {
    if (!window.confirm("ยืนยันลบรายการนัดหมายนี้?")) return;
    const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("ok", "ลบรายการนัดหมายแล้ว");
      await fetchOverview();
    }
  };

  const handleCreateBattery = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/batteries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newBattery, branch_slug: branchSlug }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast("err", json.error || "เพิ่มแบตเตอรี่ไม่สำเร็จ");
      return;
    }
    showToast("ok", "เพิ่มรุ่นแบตเตอรี่ใหม่ในสาขาสำเร็จ");
    setShowAddBattery(false);
    setNewBattery((prev) => ({
      ...prev,
      sku: "",
      model_name: "",
      compatible_cars: "",
      description: "",
    }));
    await fetchOverview();
  };

  const handlePatchBattery = async (id: number, updates: Partial<Battery>) => {
    const res = await fetch(`/api/batteries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast("ok", "อัปเดตข้อมูลสินค้าสำเร็จ");
      await fetchOverview();
    } else {
      showToast("err", "อัปเดตข้อมูลสินค้าไม่สำเร็จ");
    }
  };

  const handleDeleteBattery = async (id: number) => {
    if (!window.confirm("ยืนยันลบแบตเตอรี่รุ่นนี้ออกจากสาขา?")) return;
    const res = await fetch(`/api/batteries/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("ok", "ลบรายการแบตเตอรี่แล้ว");
      await fetchOverview();
    }
  };

  const handleSaveBranchSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBranch(true);
    try {
      const res = await fetch(`/api/branches/${branchSlug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name_th: branchForm.name_th,
          name_en: branchForm.name_en,
          short_name: branchForm.short_name,
          tagline: branchForm.tagline,
          description: branchForm.description,
          phone: branchForm.phone,
          address: branchForm.address,
          service_area: branchForm.service_area,
          opening_hours: branchForm.opening_hours,
          facebook_url: branchForm.facebook_url,
          google_maps_url: branchForm.google_maps_url,
          line_oa_id: branchForm.line_oa_id,
          line_oa_url: branchForm.line_oa_url,
          line_channel_access_token: branchForm.line_channel_access_token,
          line_target_id: branchForm.line_target_id,
          telegram_bot_token: branchForm.telegram_bot_token,
          telegram_chat_id: branchForm.telegram_chat_id,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast("err", json.error || "บันทึกการตั้งค่าไม่สำเร็จ");
        return;
      }
      showToast("ok", "บันทึกการตั้งค่าสาขาและ Token สำเร็จ");
      await fetchOverview();
    } finally {
      setSavingBranch(false);
    }
  };

  const handleTestNotification = async (channel: "line_oa" | "telegram") => {
    setTestingChannel(channel);
    try {
      const res = await fetch("/api/admin/test-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch: branchSlug, channel }),
      });
      const json = await res.json();
      if (json.result?.status === "sent") {
        showToast("ok", `ส่งข้อความทดสอบผ่าน ${channel} สำเร็จ!`);
      } else {
        showToast(
          "err",
          `สถานะ ${json.result?.status}: ${json.result?.detail || "กรุณาตรวจสอบ Token"}`
        );
      }
      await fetchOverview();
    } finally {
      setTestingChannel(null);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAdmin),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast("err", json.error || "สร้างผู้ดูแลไม่สำเร็จ");
      return;
    }
    showToast("ok", "เพิ่มบัญชีผู้ดูแลใหม่เรียบร้อย");
    setNewAdmin({
      username: "",
      password: "",
      display_name: "",
      branch_slug: branchSlug,
      role: "branch_admin",
    });
    await fetchOverview();
  };

  const handleChangeMyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.session) return;
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: data.session.uid,
        new_password: myNewPassword,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast("err", json.error || "เปลี่ยนรหัสผ่านไม่สำเร็จ");
      return;
    }
    showToast("ok", "เปลี่ยนรหัสผ่านสำเร็จ");
    setMyNewPassword("");
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        กำลังโหลดระบบจัดการหลังบ้าน...
      </div>
    );
  }

  if (!data) return null;

  const isSuper = data.session.role === "super_admin";
  const isSky = branchSlug === "nawamin";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-950 ${
                isSky ? "bg-sky-500" : "bg-amber-500"
              }`}
            >
              <BatteryCharging className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base text-white truncate">
                  Admin: {data.branch.short_name}
                </span>
                <Badge variant={isSky ? "sky" : "default"}>/{branchSlug}</Badge>
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {data.session.displayName} ({data.session.username}) •{" "}
                {isSuper ? "Super Admin" : "Branch Admin"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSuper && (
              <div className="hidden md:flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs">
                <Link
                  href="/surat/admin"
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    branchSlug === "surat"
                      ? "bg-amber-500 text-zinc-950 font-semibold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  สุราษฎร์ธานี
                </Link>
                <Link
                  href="/nawamin/admin"
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    branchSlug === "nawamin"
                      ? "bg-sky-500 text-zinc-950 font-semibold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  นวมินทร์
                </Link>
              </div>
            )}
            <Link href={`/${branchSlug}`} target="_blank">
              <Button size="sm" variant="outline">
                หน้าเว็บสาขา <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </Link>
            <Button size="sm" variant="ghost" onClick={fetchOverview} title="รีเฟรช">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="destructive" onClick={handleLogout}>
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ออก</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {toast && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
              toast.type === "ok"
                ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-300"
                : "border-red-500/40 bg-red-950/50 text-red-300"
            }`}
          >
            {toast.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            )}
            {toast.text}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">คิวนัดหมายรอยืนยัน</div>
                <div className="text-2xl font-bold text-amber-400 mt-1">
                  {data.stats.pendingAppointments}
                </div>
                <div className="text-[11px] text-slate-500">
                  ทั้งหมด {data.stats.totalAppointments} รายการ (วันนี้ {data.stats.todayAppointments})
                </div>
              </div>
              <CalendarClock className="w-8 h-8 text-amber-400/60" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">รุ่นแบตเตอรี่พร้อมขาย</div>
                <div className="text-2xl font-bold text-white mt-1">
                  {data.stats.activeBatteries}
                </div>
                <div className="text-[11px] text-slate-500">
                  สต็อกต่ำ (≤5 ลูก): {data.stats.lowStockBatteries} รุ่น
                </div>
              </div>
              <BatteryCharging className="w-8 h-8 text-sky-400/60" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">แจ้งเตือน LINE / Telegram</div>
                <div className="text-2xl font-bold text-emerald-400 mt-1">
                  {data.stats.sentNotifications}
                </div>
                <div className="text-[11px] text-slate-500">
                  LINE:{" "}
                  {data.branch.line_channel_access_token ? "ตั้งค่าแล้ว" : "ยังไม่ใส่ Token"} • TG:{" "}
                  {data.branch.telegram_bot_token ? "ตั้งค่าแล้ว" : "ยังไม่ใส่ Token"}
                </div>
              </div>
              <BellRing className="w-8 h-8 text-emerald-400/60" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">บันทึก Public IP ล็อกอิน</div>
                <div className="text-2xl font-bold text-white mt-1">
                  {data.loginLogs.length}
                </div>
                <div className="text-[11px] text-slate-500">
                  พยายามล็อกอินพลาด: {data.stats.recentFailedLogins} ครั้ง
                </div>
              </div>
              <Globe className="w-8 h-8 text-purple-400/60" />
            </CardContent>
          </Card>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {[
            { id: "appointments" as const, label: "คิวนัดหมายลูกค้า", icon: CalendarClock },
            { id: "batteries" as const, label: "สต็อก & ราคาแบตเตอรี่", icon: BatteryCharging },
            { id: "settings" as const, label: "ตั้งค่าสาขา / LINE OA / Telegram", icon: Settings },
            { id: "security" as const, label: "Public IP Logs & ผู้ดูแล", icon: ShieldCheck },
            { id: "database" as const, label: "Database Studio (แก้ไข DB)", icon: Database },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant={active ? (isSky ? "sky" : "default") : "outline"}
                onClick={() => setTab(item.id)}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Button>
            );
          })}
        </div>

        {/* TAB 1: APPOINTMENTS */}
        {tab === "appointments" && (
          <Card>
            <CardHeader>
              <CardTitle>รายการจองคิวเปลี่ยนแบตเตอรี่ ({data.appointments.length})</CardTitle>
              <CardDescription>
                จัดการสถานะการนัดหมายและส่งแจ้งเตือนเข้า LINE OA / Telegram ซ้ำได้ทันที
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.appointments.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  ยังไม่มีรายการนัดหมายในสาขานี้ — ลองทดสอบจองคิวจากหน้าเว็บ{" "}
                  <Link href={`/${branchSlug}#booking`} className="text-amber-400 underline">
                    /{branchSlug}#booking
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.appointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-amber-300">
                              {appt.booking_code}
                            </span>
                            <Badge variant="secondary">
                              {serviceTypeLabel(appt.service_type)}
                            </Badge>
                            <Badge
                              variant={
                                appt.status === "completed"
                                  ? "success"
                                  : appt.status === "cancelled"
                                  ? "destructive"
                                  : "default"
                              }
                            >
                              {appointmentStatusLabel(appt.status)}
                            </Badge>
                          </div>
                          <div className="text-sm font-semibold text-white">
                            {appt.customer_name} • โทร {appt.customer_phone}
                            {appt.customer_line_id ? ` • LINE: ${appt.customer_line_id}` : ""}
                          </div>
                          <div className="text-xs text-slate-300">
                            รถ: {appt.car_brand} {appt.car_model} {appt.car_year}{" "}
                            {appt.license_plate ? `(${appt.license_plate})` : ""} | แบต:{" "}
                            <span className="text-amber-300">{appt.battery_label}</span>
                          </div>
                          <div className="text-xs text-slate-400">
                            นัดหมาย: {appt.appointment_date} ({appt.appointment_time}) • จุดนัดพบ:{" "}
                            {appt.location_address || "-"}
                            {appt.location_map_url && (
                              <>
                                {" "}
                                <a
                                  href={appt.location_map_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-sky-400 underline"
                                >
                                  เปิดแผนที่
                                </a>
                              </>
                            )}
                          </div>
                          {appt.notes && (
                            <div className="text-xs text-slate-400">
                              หมายเหตุลูกค้า: {appt.notes}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Select
                            className="w-40 h-8 text-xs"
                            value={appt.status}
                            onChange={(e) =>
                              handleUpdateAppointment(appt.id, {
                                status: e.target.value as AppointmentStatus,
                              })
                            }
                          >
                            <option value="pending">รอยืนยัน</option>
                            <option value="confirmed">ยืนยันแล้ว</option>
                            <option value="in_progress">กำลังส่งช่าง/ดำเนินการ</option>
                            <option value="completed">เสร็จสิ้น</option>
                            <option value="cancelled">ยกเลิก</option>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleUpdateAppointment(appt.id, {
                                resend_notifications: true,
                              })
                            }
                          >
                            <Send className="w-3.5 h-3.5" />
                            แจ้ง LINE/TG ซ้ำ
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDeleteAppointment(appt.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-[11px] text-slate-500">
                        <div className="flex items-center gap-3">
                          <span>LINE: {appt.line_notify_status}</span>
                          <span>Telegram: {appt.telegram_notify_status}</span>
                          <span>IP ลูกค้า: {appt.client_ip || "-"}</span>
                        </div>
                        <span>สร้างเมื่อ: {formatThaiDateTime(appt.created_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* TAB 2: BATTERIES */}
        {tab === "batteries" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                แคตตาล็อกแบตเตอรี่ ({data.batteries.length} รุ่น)
              </h2>
              <Button
                size="sm"
                variant={isSky ? "sky" : "default"}
                onClick={() => setShowAddBattery((v) => !v)}
              >
                <Plus className="w-4 h-4" />
                {showAddBattery ? "ปิดฟอร์ม" : "เพิ่มแบตเตอรี่รุ่นใหม่"}
              </Button>
            </div>

            {showAddBattery && (
              <Card className="border-amber-500/40">
                <CardHeader>
                  <CardTitle className="text-base">
                    เพิ่มรุ่นแบตเตอรี่ใน {data.branch.short_name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateBattery} className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label>SKU *</Label>
                      <Input
                        required
                        placeholder="เช่น GS-LN3-EFB"
                        value={newBattery.sku}
                        onChange={(e) =>
                          setNewBattery({ ...newBattery, sku: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>ยี่ห้อ *</Label>
                      <Input
                        required
                        value={newBattery.brand}
                        onChange={(e) =>
                          setNewBattery({ ...newBattery, brand: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>ชื่อรุ่น *</Label>
                      <Input
                        required
                        placeholder="เช่น MFX 80L"
                        value={newBattery.model_name}
                        onChange={(e) =>
                          setNewBattery({ ...newBattery, model_name: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>ประเภท</Label>
                      <Select
                        value={newBattery.battery_type}
                        onChange={(e) =>
                          setNewBattery({
                            ...newBattery,
                            battery_type: e.target.value as BatteryType,
                          })
                        }
                      >
                        <option value="SMF">SMF</option>
                        <option value="EFB">EFB</option>
                        <option value="AGM">AGM</option>
                        <option value="DIN">DIN</option>
                        <option value="JIS">JIS</option>
                        <option value="Hybrid">Hybrid</option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label>ความจุ (Ah)</Label>
                      <Input
                        type="number"
                        value={newBattery.capacity_ah}
                        onChange={(e) =>
                          setNewBattery({
                            ...newBattery,
                            capacity_ah: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>กำลังสตาร์ท (CCA)</Label>
                      <Input
                        type="number"
                        value={newBattery.cca}
                        onChange={(e) =>
                          setNewBattery({ ...newBattery, cca: Number(e.target.value) })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>ราคาปกติ (บาท)</Label>
                      <Input
                        type="number"
                        value={newBattery.price_thb}
                        onChange={(e) =>
                          setNewBattery({
                            ...newBattery,
                            price_thb: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>ส่วนลดเทิร์นลูกเก่า (บาท)</Label>
                      <Input
                        type="number"
                        value={newBattery.trade_in_discount_thb}
                        onChange={(e) =>
                          setNewBattery({
                            ...newBattery,
                            trade_in_discount_thb: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>จำนวนสต็อก</Label>
                      <Input
                        type="number"
                        value={newBattery.stock_qty}
                        onChange={(e) =>
                          setNewBattery({
                            ...newBattery,
                            stock_qty: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label>รุ่นรถที่รองรับ *</Label>
                      <Input
                        required
                        placeholder="Toyota Revo, Fortuner, Isuzu D-Max..."
                        value={newBattery.compatible_cars}
                        onChange={(e) =>
                          setNewBattery({
                            ...newBattery,
                            compatible_cars: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>สีฝาบนในโมเดล 3D</Label>
                      <Input
                        type="color"
                        value={newBattery.top_color}
                        onChange={(e) =>
                          setNewBattery({ ...newBattery, top_color: e.target.value })
                        }
                      />
                    </div>
                    <div className="sm:col-span-3 flex justify-end pt-2">
                      <Button type="submit">
                        <Save className="w-4 h-4" />
                        บันทึกแบตเตอรี่ใหม่
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">รุ่น / SKU</th>
                    <th className="px-4 py-3">สเปก</th>
                    <th className="px-4 py-3">ราคาปกติ / หลังเทิร์น</th>
                    <th className="px-4 py-3">สต็อก</th>
                    <th className="px-4 py-3">สถานะ</th>
                    <th className="px-4 py-3 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-950/60">
                  {data.batteries.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">
                          {b.brand} {b.model_name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {b.sku} • {b.battery_type}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {b.capacity_ah}Ah / {b.cca}CCA ({b.warranty_months} ด.)
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-amber-400">
                          {formatTHB(Math.max(0, b.price_thb - b.trade_in_discount_thb))}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          ปกติ {formatTHB(b.price_thb)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 w-6 p-0"
                            onClick={() =>
                              handlePatchBattery(b.id, {
                                stock_qty: Math.max(0, b.stock_qty - 1),
                              })
                            }
                          >
                            -
                          </Button>
                          <span className="w-8 text-center font-mono font-bold">
                            {b.stock_qty}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 w-6 p-0"
                            onClick={() =>
                              handlePatchBattery(b.id, {
                                stock_qty: b.stock_qty + 1,
                              })
                            }
                          >
                            +
                          </Button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          size="sm"
                          variant={b.is_active ? "secondary" : "outline"}
                          className="h-7 text-[11px]"
                          onClick={() =>
                            handlePatchBattery(b.id, {
                              is_active: b.is_active ? 0 : 1,
                            })
                          }
                        >
                          {b.is_active ? "เปิดขาย" : "ซ่อนไว้"}
                        </Button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteBattery(b.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: BRANCH SETTINGS, LINE OA & TELEGRAM */}
        {tab === "settings" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>ตั้งค่าสาขา & การเชื่อมต่อ LINE OA / Telegram</CardTitle>
                <CardDescription>
                  Token จะถูกเก็บในฐานข้อมูลฝั่งเซิร์ฟเวอร์เท่านั้น ไม่เปิดเผยในหน้าเว็บสาธารณะ
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveBranchSettings} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>ชื่อสาขา (ภาษาไทย)</Label>
                      <Input
                        value={branchForm.name_th ?? ""}
                        onChange={(e) =>
                          setBranchForm({ ...branchForm, name_th: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>เบอร์โทรศัพท์สาขา</Label>
                      <Input
                        value={branchForm.phone ?? ""}
                        onChange={(e) =>
                          setBranchForm({ ...branchForm, phone: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>เวลาทำการ</Label>
                      <Input
                        value={branchForm.opening_hours ?? ""}
                        onChange={(e) =>
                          setBranchForm({
                            ...branchForm,
                            opening_hours: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Facebook Page URL</Label>
                      <Input
                        value={branchForm.facebook_url ?? ""}
                        onChange={(e) =>
                          setBranchForm({
                            ...branchForm,
                            facebook_url: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>พื้นที่ให้บริการ</Label>
                    <Input
                      value={branchForm.service_area ?? ""}
                      onChange={(e) =>
                        setBranchForm({ ...branchForm, service_area: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>รายละเอียดสาขา</Label>
                    <Textarea
                      value={branchForm.description ?? ""}
                      onChange={(e) =>
                        setBranchForm({ ...branchForm, description: e.target.value })
                      }
                    />
                  </div>

                  {/* LINE OA Integration */}
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-emerald-300">
                        LINE OA (Messaging API Push / Flex Notification)
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={testingChannel === "line_oa"}
                        onClick={() => handleTestNotification("line_oa")}
                      >
                        <Send className="w-3.5 h-3.5" />
                        ทดสอบส่ง LINE OA
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>LINE OA ID (แสดงหน้าเว็บ)</Label>
                        <Input
                          value={branchForm.line_oa_id ?? ""}
                          onChange={(e) =>
                            setBranchForm({ ...branchForm, line_oa_id: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>LINE Add Friend URL</Label>
                        <Input
                          value={branchForm.line_oa_url ?? ""}
                          onChange={(e) =>
                            setBranchForm({ ...branchForm, line_oa_url: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label>LINE Channel Access Token (Long-lived)</Label>
                        <Input
                          type="password"
                          placeholder="ใส่ Channel Access Token จาก LINE Developers Console"
                          value={branchForm.line_channel_access_token ?? ""}
                          onChange={(e) =>
                            setBranchForm({
                              ...branchForm,
                              line_channel_access_token: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label>LINE Target User ID หรือ Group ID (U... / C...)</Label>
                        <Input
                          placeholder="เช่น Cxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                          value={branchForm.line_target_id ?? ""}
                          onChange={(e) =>
                            setBranchForm({
                              ...branchForm,
                              line_target_id: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* Telegram Integration */}
                  <div className="rounded-xl border border-sky-500/30 bg-sky-950/15 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-sky-300">
                        Telegram Group Notification (Bot API)
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={testingChannel === "telegram"}
                        onClick={() => handleTestNotification("telegram")}
                      >
                        <Send className="w-3.5 h-3.5" />
                        ทดสอบส่ง Telegram
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Telegram Bot Token (จาก @BotFather)</Label>
                        <Input
                          type="password"
                          placeholder="123456789:AAF..."
                          value={branchForm.telegram_bot_token ?? ""}
                          onChange={(e) =>
                            setBranchForm({
                              ...branchForm,
                              telegram_bot_token: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Telegram Group Chat ID (เช่น -100...)</Label>
                        <Input
                          placeholder="-1001234567890"
                          value={branchForm.telegram_chat_id ?? ""}
                          onChange={(e) =>
                            setBranchForm({
                              ...branchForm,
                              telegram_chat_id: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={savingBranch}>
                      <Save className="w-4 h-4" />
                      {savingBranch ? "กำลังบันทึก..." : "บันทึกการตั้งค่าทั้งหมด"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Notification Audit Logs */}
            <Card className="lg:col-span-4 h-fit">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="w-4 h-4 text-amber-400" />
                  ประวัติการส่งแจ้งเตือนล่าสุด
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 max-h-[600px] overflow-y-auto">
                {data.notificationLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">ยังไม่มีประวัติการส่งแจ้งเตือน</p>
                ) : (
                  data.notificationLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold uppercase text-slate-200">
                          {log.channel}
                        </span>
                        <Badge
                          variant={
                            log.status === "sent"
                              ? "success"
                              : log.status === "failed"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {log.status}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">
                        {log.response_detail}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {formatThaiDateTime(log.created_at)}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 4: SECURITY & PUBLIC IP LOGS */}
        {tab === "security" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-amber-400" />
                  บันทึก Public IP การเข้าสู่ระบบแอดมิน (Login Audit Logs)
                </CardTitle>
                <CardDescription>
                  เก็บประวัติ Public IP, Forwarded IP, แหล่งตรวจจับ และ User-Agent ทุกครั้งที่มีการล็อกอินที่ /surat/login หรือ /nawamin/login
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="px-3 py-2.5">เวลา</th>
                        <th className="px-3 py-2.5">สาขา</th>
                        <th className="px-3 py-2.5">ผู้ใช้</th>
                        <th className="px-3 py-2.5">สถานะ</th>
                        <th className="px-3 py-2.5">Public IP</th>
                        <th className="px-3 py-2.5">แหล่งตรวจจับ / Remote IP</th>
                        <th className="px-3 py-2.5">อุปกรณ์ (User-Agent)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 bg-slate-950/60">
                      {data.loginLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-900/50">
                          <td className="px-3 py-2 whitespace-nowrap text-slate-400">
                            {formatThaiDateTime(log.created_at)}
                          </td>
                          <td className="px-3 py-2 font-mono">{log.branch_slug}</td>
                          <td className="px-3 py-2 font-semibold text-white">
                            {log.username}
                          </td>
                          <td className="px-3 py-2">
                            <Badge
                              variant={
                                log.status === "success" ? "success" : "destructive"
                              }
                            >
                              {log.status === "success"
                                ? "สำเร็จ"
                                : `ล้มเหลว (${log.failure_reason})`}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 font-mono font-bold text-amber-300">
                            {log.public_ip}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                            {log.ip_source} • {log.remote_ip}
                          </td>
                          <td
                            className="px-3 py-2 max-w-[240px] truncate text-slate-500"
                            title={log.user_agent}
                          >
                            {log.user_agent}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Change own password */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    เปลี่ยนรหัสผ่านบัญชีปัจจุบัน ({data.session.username})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleChangeMyPassword} className="flex gap-2">
                    <Input
                      type="password"
                      required
                      minLength={6}
                      placeholder="ใส่รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
                      value={myNewPassword}
                      onChange={(e) => setMyNewPassword(e.target.value)}
                    />
                    <Button type="submit">เปลี่ยนรหัส</Button>
                  </form>
                </CardContent>
              </Card>

              {/* Super admin create user */}
              {isSuper && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-sky-400" />
                      เพิ่มบัญชีแอดมินประจำสาขา
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateAdmin} className="grid gap-3 sm:grid-cols-2">
                      <Input
                        required
                        placeholder="Username (อังกฤษ/ตัวเลข)"
                        value={newAdmin.username}
                        onChange={(e) =>
                          setNewAdmin({ ...newAdmin, username: e.target.value })
                        }
                      />
                      <Input
                        required
                        type="password"
                        placeholder="Password"
                        value={newAdmin.password}
                        onChange={(e) =>
                          setNewAdmin({ ...newAdmin, password: e.target.value })
                        }
                      />
                      <Input
                        required
                        placeholder="ชื่อที่แสดง เช่น แอดมินสุราษฎร์"
                        value={newAdmin.display_name}
                        onChange={(e) =>
                          setNewAdmin({ ...newAdmin, display_name: e.target.value })
                        }
                      />
                      <Select
                        value={newAdmin.branch_slug}
                        onChange={(e) =>
                          setNewAdmin({
                            ...newAdmin,
                            branch_slug: e.target.value as "all" | BranchSlug,
                          })
                        }
                      >
                        <option value="surat">เฉพาะสาขาสุราษฎร์ธานี</option>
                        <option value="nawamin">เฉพาะสาขานวมินทร์</option>
                        <option value="all">ทุกสาขา (All Branches)</option>
                      </Select>
                      <div className="sm:col-span-2 flex justify-end">
                        <Button type="submit" variant="sky" size="sm">
                          <UserPlus className="w-3.5 h-3.5" />
                          สร้างบัญชีแอดมิน
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: DATABASE STUDIO */}
        {tab === "database" && (
          <DatabaseStudio isSuperAdmin={isSuper} branchSlug={branchSlug} />
        )}
      </main>
    </div>
  );
}

