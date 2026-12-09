"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BatteryCharging,
  Clock,
  ExternalLink,
  Facebook,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Battery3DViewer } from "@/components/three/Battery3DViewer";
import { AppointmentBookingForm } from "@/components/branch/AppointmentBookingForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/form-controls";
import type { Battery, PublicBranch } from "@/lib/types";
import { formatTHB } from "@/lib/utils";

interface BranchExperienceProps {
  branch: PublicBranch;
  batteries: Battery[];
}

const BATTERY_TYPES = ["ALL", "SMF", "EFB", "AGM", "DIN", "Hybrid"] as const;

export function BranchExperience({ branch, batteries }: BranchExperienceProps) {
  const isSky = branch.slug === "nawamin";
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<(typeof BATTERY_TYPES)[number]>("ALL");
  const [activeBatteryId, setActiveBatteryId] = useState<number | null>(
    batteries[0]?.id ?? null
  );
  const [bookingBatteryId, setBookingBatteryId] = useState<number | null>(
    batteries[0]?.id ?? null
  );

  const activeBattery = useMemo(
    () => batteries.find((b) => b.id === activeBatteryId) ?? batteries[0] ?? null,
    [batteries, activeBatteryId]
  );

  const filteredBatteries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batteries.filter((b) => {
      if (typeFilter !== "ALL" && b.battery_type !== typeFilter) return false;
      if (!q) return true;
      return (
        b.brand.toLowerCase().includes(q) ||
        b.model_name.toLowerCase().includes(q) ||
        b.compatible_cars.toLowerCase().includes(q) ||
        b.sku.toLowerCase().includes(q) ||
        b.battery_type.toLowerCase().includes(q)
      );
    });
  }, [batteries, search, typeFilter]);

  const scrollToBookingWithBattery = (id: number) => {
    setBookingBatteryId(id);
    setActiveBatteryId(id);
    const el = document.getElementById("booking");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="space-y-14">
      {/* Branch Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-950 p-6 sm:p-10">
        <div
          className={`pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-3xl opacity-20 ${
            isSky ? "bg-sky-500" : "bg-amber-500"
          }`}
        />
        <div className="relative grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isSky ? "sky" : "default"}>
                <MapPin className="w-3.5 h-3.5" />
                {branch.short_name}
              </Badge>
              <Badge variant="success">
                <ShieldCheck className="w-3.5 h-3.5" />
                พร้อมบริการเปลี่ยนนอกสถานที่
              </Badge>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {branch.name_th}
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">
              {branch.description}
            </p>

            <div className="grid gap-3 sm:grid-cols-2 text-xs text-slate-300">
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3">
                <Phone
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isSky ? "text-sky-400" : "text-amber-400"
                  }`}
                />
                <div>
                  <div className="text-slate-400">สายด่วนสาขา</div>
                  <div className="font-semibold text-white">{branch.phone}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3">
                <Clock
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isSky ? "text-sky-400" : "text-amber-400"
                  }`}
                />
                <div>
                  <div className="text-slate-400">เวลาทำการ</div>
                  <div className="font-semibold text-white">{branch.opening_hours}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 sm:col-span-2">
                <MapPin
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isSky ? "text-sky-400" : "text-amber-400"
                  }`}
                />
                <div>
                  <div className="text-slate-400">พื้นที่ให้บริการหลัก</div>
                  <div className="font-medium text-slate-200">{branch.service_area}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a href="#booking">
                <Button size="lg" variant={isSky ? "sky" : "default"}>
                  <Zap className="w-4 h-4" />
                  จองคิวเปลี่ยนแบตเตอรี่ทันที
                </Button>
              </a>
              <a href={branch.facebook_url} target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline">
                  <Facebook className="w-4 h-4 text-blue-400" />
                  Facebook เพจสาขา
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </a>
              <a href={branch.line_oa_url} target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline">
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  LINE OA ({branch.line_oa_id})
                </Button>
              </a>
            </div>
          </div>

          {/* 3D Interactive Battery Inspector */}
          <div className="lg:col-span-5">
            <Battery3DViewer
              battery={activeBattery}
              heightClassName="h-[340px] sm:h-[380px]"
              onBookSelected={
                activeBattery
                  ? () => scrollToBookingWithBattery(activeBattery.id)
                  : undefined
              }
            />
          </div>
        </div>
      </section>

      {/* Live Branch Catalog & Vehicle Finder */}
      <section id="catalog" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge variant={isSky ? "sky" : "default"} className="mb-2">
              <BatteryCharging className="w-3.5 h-3.5" />
              แคตตาล็อกและราคาสดจากฐานข้อมูลสาขา
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              ค้นหาแบตเตอรี่ตามรุ่นรถ ({branch.short_name})
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              คลิก <strong className="text-slate-200">“ดูโมเดล 3D”</strong> เพื่อตรวจสอบสเปกและโครงสร้างแบตเตอรี่แบบเรียลไทม์ หรือคลิก <strong className="text-slate-200">“จองรุ่นนี้”</strong>
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              placeholder="ค้นหารุ่นรถ เช่น Vios, Revo, Mazda 2, BMW..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {BATTERY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                typeFilter === type
                  ? isSky
                    ? "border-sky-500 bg-sky-500/20 text-sky-300"
                    : "border-amber-500 bg-amber-500/20 text-amber-300"
                  : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
              }`}
            >
              {type === "ALL" ? `ทั้งหมด (${batteries.length})` : type}
            </button>
          ))}
        </div>

        {filteredBatteries.length === 0 ? (
          <Card className="p-10 text-center text-slate-400">
            ไม่พบรุ่นแบตเตอรี่ที่ตรงกับคำค้นหา “{search}” — คุณสามารถจองคิวและเลือก{" "}
            <strong className="text-white">“ให้ช่างแนะนำรุ่นที่เหมาะสม”</strong> ได้ด้านล่าง
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredBatteries.map((b) => {
              const netPrice = Math.max(0, b.price_thb - b.trade_in_discount_thb);
              const isSelected3D = activeBattery?.id === b.id;

              return (
                <Card
                  key={b.id}
                  className={`flex flex-col justify-between transition-all ${
                    isSelected3D
                      ? isSky
                        ? "border-sky-500/70 ring-1 ring-sky-500/40"
                        : "border-amber-500/70 ring-1 ring-amber-500/40"
                      : "hover:border-slate-700"
                  }`}
                >
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full border border-white/20"
                            style={{ backgroundColor: b.top_color }}
                          />
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            {b.brand}
                          </span>
                          <Badge variant="secondary">{b.battery_type}</Badge>
                        </div>
                        <h3 className="text-lg font-bold text-white mt-1">
                          {b.model_name}
                        </h3>
                        <div className="text-[11px] font-mono text-slate-500">
                          SKU: {b.sku}
                        </div>
                      </div>
                      <Badge variant={b.stock_qty > 0 ? "success" : "destructive"}>
                        {b.stock_qty > 0 ? `พร้อมส่ง (${b.stock_qty})` : "สินค้าหมด"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-950/75 border border-slate-800/80 p-2.5 text-center">
                      <div>
                        <div className="text-[10px] text-slate-500">ความจุ</div>
                        <div className="text-sm font-bold text-white">
                          {b.capacity_ah} Ah
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">กำลังสตาร์ท</div>
                        <div className="text-sm font-bold text-amber-300">
                          {b.cca} CCA
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">รับประกัน</div>
                        <div className="text-sm font-bold text-emerald-300">
                          {b.warranty_months} เดือน
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-slate-400">
                      <div>
                        <span className="text-slate-500">ขั้ว/ขนาด: </span>
                        <span className="text-slate-300">
                          {b.terminal_type} • {b.dimensions_mm} มม.
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">รองรับรถ: </span>
                        <span className="text-slate-200">{b.compatible_cars}</span>
                      </div>
                      {b.description && (
                        <p className="text-slate-400 pt-1 line-clamp-2">
                          {b.description}
                        </p>
                      )}
                    </div>
                  </CardContent>

                  <div className="border-t border-slate-800/80 p-5 pt-4 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          ราคาเทิร์นลูกเก่า (ลด {formatTHB(b.trade_in_discount_thb)})
                        </div>
                        <div className="text-2xl font-extrabold text-amber-400">
                          {formatTHB(netPrice)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-slate-500">ราคาปกติ</div>
                        <div className="text-xs text-slate-400 line-through">
                          {formatTHB(b.price_thb)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setActiveBatteryId(b.id);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        ดูโมเดล 3D
                      </Button>
                      <Button
                        type="button"
                        variant={isSky ? "sky" : "default"}
                        size="sm"
                        onClick={() => scrollToBookingWithBattery(b.id)}
                      >
                        จองรุ่นนี้
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Appointment Booking Form */}
      <section>
        <AppointmentBookingForm
          branch={branch}
          batteries={batteries}
          selectedBatteryId={bookingBatteryId}
          onSelectBatteryId={setBookingBatteryId}
        />
      </section>

      {/* Branch Admin Quick Entry Banner */}
      <section className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">
              สำหรับเจ้าหน้าที่และผู้ดูแล {branch.short_name}
            </div>
            <div className="text-xs text-slate-400">
              จัดการคิวลูกค้า อัปเดตสต็อกราคา ตั้งค่า LINE OA / Telegram ตรวจสอบ IP ล็อกอิน และแก้ไขฐานข้อมูล
            </div>
          </div>
        </div>
        <Link href={`/${branch.slug}/login`}>
          <Button variant="outline" size="sm">
            เข้าสู่ระบบ /{branch.slug}/login
          </Button>
        </Link>
      </section>
    </div>
  );
}

