"use client";

import React, { useEffect, useState } from "react";
import {
  BellRing,
  CalendarClock,
  Car,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  Send,
  Truck,
  Wrench,
} from "lucide-react";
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
import type { Appointment, Battery, PublicBranch, ServiceType } from "@/lib/types";
import { formatTHB, serviceTypeLabel } from "@/lib/utils";

interface AppointmentBookingFormProps {
  branch: PublicBranch;
  batteries: Battery[];
  selectedBatteryId: number | null;
  onSelectBatteryId: (id: number | null) => void;
}

const TIME_SLOTS = [
  "ด่วนที่สุด (ภายใน 30-45 นาที)",
  "08:00 - 09:30",
  "09:30 - 11:00",
  "11:00 - 13:00",
  "13:00 - 15:00",
  "15:00 - 17:00",
  "17:00 - 19:30",
  "19:30 - 21:30",
];

export function AppointmentBookingForm({
  branch,
  batteries,
  selectedBatteryId,
  onSelectBatteryId,
}: AppointmentBookingFormProps) {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [serviceType, setServiceType] = useState<ServiceType>("onsite_delivery");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerLineId, setCustomerLineId] = useState("");
  const [carBrand, setCarBrand] = useState("");
  const [carModel, setCarModel] = useState("");
  const [carYear, setCarYear] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [appointmentTime, setAppointmentTime] = useState(TIME_SLOTS[0]);
  const [locationAddress, setLocationAddress] = useState("");
  const [locationMapUrl, setLocationMapUrl] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    appointment: Appointment;
    notifications: {
      line: { status: string; detail: string };
      telegram: { status: string; detail: string };
    };
  } | null>(null);

  useEffect(() => {
    setErrorMsg(null);
  }, [selectedBatteryId]);

  const isSky = branch.slug === "nawamin";

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg("เบราว์เซอร์ไม่รองรับการดึงพิกัด GPS");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const url = `https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
        setLocationMapUrl(url);
        if (!locationAddress) {
          setLocationAddress(
            `พิกัด GPS ปัจจุบัน (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`
          );
        }
      },
      () => {
        setErrorMsg("ไม่สามารถเข้าถึงพิกัด GPS ได้ กรุณากรอกที่อยู่หรือวางลิงก์ Google Maps");
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch_slug: branch.slug,
          service_type: serviceType,
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_line_id: customerLineId,
          car_brand: carBrand,
          car_model: carModel,
          car_year: carYear,
          license_plate: licensePlate,
          battery_id: selectedBatteryId,
          appointment_date: appointmentDate,
          appointment_time: appointmentTime,
          location_address: locationAddress,
          location_map_url: locationMapUrl,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "ไม่สามารถบันทึกการจองได้ กรุณาตรวจสอบข้อมูล");
        return;
      }

      setReceipt(data);
    } catch {
      setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    const { appointment, notifications } = receipt;
    return (
      <Card className="border-emerald-500/40 bg-emerald-950/20">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-emerald-300">
                บันทึกการนัดหมายเรียบร้อยแล้ว!
              </CardTitle>
              <CardDescription className="text-slate-300">
                รหัสจองคิวของคุณคือ{" "}
                <span className="font-mono font-bold text-white">
                  {appointment.booking_code}
                </span>
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
            <div>
              <span className="text-xs text-slate-400 block">สาขาที่รับบริการ</span>
              <span className="font-semibold text-white">{branch.name_th}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">ประเภทบริการ</span>
              <span className="font-medium text-slate-200">
                {serviceTypeLabel(appointment.service_type)}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">วัน-เวลานัดหมาย</span>
              <span className="font-medium text-amber-300">
                {appointment.appointment_date} • {appointment.appointment_time}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">รถยนต์ & แบตเตอรี่</span>
              <span className="font-medium text-slate-200">
                {appointment.car_brand} {appointment.car_model} — {appointment.battery_label}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <BellRing className="w-4 h-4 text-amber-400" />
              สถานะการแจ้งเตือนอัตโนมัติไปยังทีมงานสาขา ({branch.short_name})
            </div>
            <div className="grid gap-2 sm:grid-cols-2 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2">
                <span className="text-slate-300">LINE OA ({branch.line_oa_id})</span>
                <Badge
                  variant={
                    notifications.line.status === "sent"
                      ? "success"
                      : notifications.line.status === "skipped_unconfigured"
                      ? "secondary"
                      : "destructive"
                  }
                >
                  {notifications.line.status === "sent"
                    ? "ส่งแจ้งเตือนแล้ว"
                    : notifications.line.status === "skipped_unconfigured"
                    ? "รอตั้งค่า Token สาขา"
                    : "ส่งไม่สำเร็จ (บันทึกคิวแล้ว)"}
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2">
                <span className="text-slate-300">Telegram Group สาขา</span>
                <Badge
                  variant={
                    notifications.telegram.status === "sent"
                      ? "success"
                      : notifications.telegram.status === "skipped_unconfigured"
                      ? "secondary"
                      : "destructive"
                  }
                >
                  {notifications.telegram.status === "sent"
                    ? "ส่งเข้ากลุ่มแล้ว"
                    : notifications.telegram.status === "skipped_unconfigured"
                    ? "รอตั้งค่า Bot สาขา"
                    : "ส่งไม่สำเร็จ (บันทึกคิวแล้ว)"}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <a href={branch.line_oa_url} target="_blank" rel="noreferrer">
              <Button variant="default" size="sm">
                <MessageCircle className="w-4 h-4" />
                แชท LINE OA สาขา ({branch.line_oa_id})
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </a>
            <a href={branch.facebook_url} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm">
                ทัก Facebook เพจสาขา
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </a>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setReceipt(null);
                setNotes("");
              }}
            >
              จองคิวเพิ่มเติม
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card id="booking" className="scroll-mt-24 border-slate-800">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Badge variant={isSky ? "sky" : "default"} className="mb-2">
              <CalendarClock className="w-3.5 h-3.5" />
              จองคิวออนไลน์ • แจ้งเตือน LINE OA & Telegram ทันที
            </Badge>
            <CardTitle className="text-xl sm:text-2xl text-white">
              นัดหมายเปลี่ยนแบตเตอรี่ — {branch.short_name}
            </CardTitle>
            <CardDescription className="mt-1">
              กรอกข้อมูลรถและเวลาที่สะดวก ระบบจะส่งการแจ้งเตือนเข้า LINE OA ของสาขาและกลุ่ม Telegram ทีมช่างทันที
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Service Type Selector */}
          <div className="space-y-2">
            <Label>รูปแบบการรับบริการ</Label>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                {
                  id: "onsite_delivery" as const,
                  title: "เปลี่ยนนอกสถานที่",
                  desc: "ช่างขับรถไปเปลี่ยนถึงบ้าน/ที่ทำงาน",
                  icon: Truck,
                },
                {
                  id: "in_store" as const,
                  title: "เข้าเปลี่ยนที่หน้าร้าน",
                  desc: "จองคิวล่วงหน้า เข้าเปลี่ยนทันทีไม่ต้องรอ",
                  icon: Wrench,
                },
                {
                  id: "diagnostic_check" as const,
                  title: "ตรวจเช็คแบต-ไดชาร์จ",
                  desc: "วัดค่า CCA เช็คไฟรั่ว & แรงดันไดชาร์จ",
                  icon: Car,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = serviceType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setServiceType(opt.id)}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      active
                        ? isSky
                          ? "border-sky-500 bg-sky-500/10 text-white"
                          : "border-amber-500 bg-amber-500/10 text-white"
                        : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mb-1.5 ${
                        active
                          ? isSky
                            ? "text-sky-400"
                            : "text-amber-400"
                          : "text-slate-400"
                      }`}
                    />
                    <span className="text-sm font-semibold">{opt.title}</span>
                    <span className="text-xs text-slate-400 mt-0.5">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="customerName">ชื่อ-นามสกุล / ชื่อเล่น *</Label>
              <Input
                id="customerName"
                required
                placeholder="เช่น คุณสมชาย"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customerPhone">เบอร์โทรศัพท์ติดต่อ *</Label>
              <Input
                id="customerPhone"
                required
                type="tel"
                placeholder="08X-XXX-XXXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customerLineId">LINE ID (ถ้ามี)</Label>
              <Input
                id="customerLineId"
                placeholder="สำหรับส่งพิกัด/ยืนยันคิว"
                value={customerLineId}
                onChange={(e) => setCustomerLineId(e.target.value)}
              />
            </div>
          </div>

          {/* Vehicle Info */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="carBrand">ยี่ห้อรถ *</Label>
              <Input
                id="carBrand"
                required
                placeholder="Toyota, Honda, Isuzu..."
                value={carBrand}
                onChange={(e) => setCarBrand(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="carModel">รุ่นรถ *</Label>
              <Input
                id="carModel"
                required
                placeholder="Vios, Revo, Civic..."
                value={carModel}
                onChange={(e) => setCarModel(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="carYear">ปีรถ</Label>
              <Input
                id="carYear"
                placeholder="เช่น 2021"
                value={carYear}
                onChange={(e) => setCarYear(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="licensePlate">ทะเบียนรถ</Label>
              <Input
                id="licensePlate"
                placeholder="เช่น กข 1234"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value)}
              />
            </div>
          </div>

          {/* Battery Selection + Date/Time */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="batterySelect">รุ่นแบตเตอรี่ที่ต้องการ</Label>
              <Select
                id="batterySelect"
                value={selectedBatteryId ?? ""}
                onChange={(e) =>
                  onSelectBatteryId(e.target.value ? Number(e.target.value) : null)
                }
              >
                <option value="">ให้ช่างแนะนำรุ่นที่เหมาะสม</option>
                {batteries.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.brand} {b.model_name} ({b.capacity_ah}Ah) —{" "}
                    {formatTHB(Math.max(0, b.price_thb - b.trade_in_discount_thb))}{" "}
                    (หลังเทิร์น)
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="appointmentDate">วันที่นัดหมาย *</Label>
              <Input
                id="appointmentDate"
                type="date"
                required
                min={todayStr}
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="appointmentTime">ช่วงเวลาที่สะดวก *</Label>
              <Select
                id="appointmentTime"
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Location */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="locationAddress">
                {serviceType === "onsite_delivery"
                  ? "ที่อยู่ / จุดนัดพบให้ช่างไปเปลี่ยน *"
                  : "ที่อยู่หรือโซนที่เดินทางมา (ไม่บังคับ)"}
              </Label>
              <Input
                id="locationAddress"
                required={serviceType === "onsite_delivery"}
                placeholder="บ้านเลขที่ ซอย อาคาร หรือจุดสังเกต..."
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="locationMapUrl">ลิงก์ Google Maps / พิกัด GPS</Label>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="text-xs text-amber-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <MapPin className="w-3 h-3" /> ใช้พิกัดปัจจุบัน
                </button>
              </div>
              <Input
                id="locationMapUrl"
                placeholder="https://maps.google.com/..."
                value={locationMapUrl}
                onChange={(e) => setLocationMapUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">อาการเบื้องต้น / หมายเหตุเพิ่มเติม</Label>
            <Textarea
              id="notes"
              placeholder="เช่น สตาร์ทไม่ติดเลย ไฟหน้าปัดกระพริบ, ต้องการใบกำกับภาษี, มีลูกเก่าเทิร์น..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-sm text-red-300">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-400">
              ระบบจะส่งแจ้งเตือนไปยัง <strong className="text-slate-200">LINE OA {branch.line_oa_id}</strong>{" "}
              และ <strong className="text-slate-200">Telegram Group</strong> ของ{branch.short_name}อัตโนมัติ
            </p>
            <Button
              type="submit"
              size="lg"
              variant={isSky ? "sky" : "default"}
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              <Send className="w-4 h-4" />
              {submitting ? "กำลังบันทึกและส่งแจ้งเตือน..." : "ยืนยันการจองคิวทันที"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

