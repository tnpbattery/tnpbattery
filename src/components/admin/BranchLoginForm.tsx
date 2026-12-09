"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BatteryCharging,
  Globe,
  KeyRound,
  Lock,
  ShieldAlert,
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
import { Input, Label } from "@/components/ui/form-controls";
import type { PublicBranch } from "@/lib/types";

interface BranchLoginFormProps {
  branch: PublicBranch;
}

export function BranchLoginForm({ branch }: BranchLoginFormProps) {
  const router = useRouter();
  const isSky = branch.slug === "nawamin";

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [clientPublicIp, setClientPublicIp] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("https://api.ipify.org?format=json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ip?: string } | null) => {
        if (active && data?.ip) {
          setClientPublicIp(data.ip);
        }
      })
      .catch(() => {
        // Server will fall back to proxy headers / egress IP lookup
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch: branch.slug,
          username,
          password,
          clientPublicIp: clientPublicIp || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "เข้าสู่ระบบไม่สำเร็จ");
        return;
      }
      router.push(`/${branch.slug}/admin`);
      router.refresh();
    } catch {
      setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-grid-pattern relative overflow-hidden">
      <div
        className={`pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full blur-3xl opacity-20 ${
          isSky ? "bg-sky-500" : "bg-amber-500"
        }`}
      />

      <div className="w-full max-w-md space-y-5 relative z-10">
        <div className="flex items-center justify-between">
          <Link
            href={`/${branch.slug}`}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            กลับหน้า{branch.short_name}
          </Link>
          <Badge variant={isSky ? "sky" : "default"}>/{branch.slug}/login</Badge>
        </div>

        <Card className="border-slate-800 shadow-2xl">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 shadow-lg shadow-amber-500/20">
              <BatteryCharging className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-xl text-white">
                เข้าสู่ระบบผู้ดูแลสาขา
              </CardTitle>
              <CardDescription className="mt-1">
                {branch.name_th}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username">ชื่อผู้ใช้งาน (Username)</Label>
                <Input
                  id="username"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">รหัสผ่าน (Password)</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                />
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-300">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                variant={isSky ? "sky" : "default"}
                className="w-full"
                disabled={loading}
              >
                <KeyRound className="w-4 h-4" />
                {loading ? "กำลังตรวจสอบสิทธิ์ & บันทึก IP..." : "เข้าสู่ระบบผู้ดูแลสาขา"}
              </Button>
            </form>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs text-slate-400 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-200 font-medium">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                ระบบบันทึกความปลอดภัย (Public IP Audit Log)
              </div>
              <p className="leading-relaxed">
                การเข้าสู่ระบบทุกครั้ง (ทั้งสำเร็จและไม่สำเร็จ) จะถูกบันทึก{" "}
                <strong className="text-slate-200">Public IP Address</strong>,{" "}
                อุปกรณ์ และเวลาเข้าใช้งานลงฐานข้อมูลอัตโนมัติ
              </p>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 pt-1">
                <Globe className="w-3.5 h-3.5" />
                Public IP ที่ตรวจพบ: {clientPublicIp || "กำลังตรวจสอบผ่านเซิร์ฟเวอร์..."}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

