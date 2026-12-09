import Link from "next/link";
import { BatteryCharging, ExternalLink, Lock, ShieldCheck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950/90 mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-zinc-950">
                <BatteryCharging className="h-4 w-4" />
              </div>
              <span className="font-bold text-white">
                ธนพัฒน์แบตเตอรี่ (TanapatBattery)
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              ศูนย์จำหน่ายและติดตั้งแบตเตอรี่รถยนต์มาตรฐานมืออาชีพ
              พร้อมบริการเปลี่ยนนอกสถานที่ สำรองไฟขณะเปลี่ยนไม่ให้ระบบรถรีเซ็ต
              และตรวจเช็คไดชาร์จฟรีทุกครั้ง
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              รับประกันแบตเตอรี่แท้จากศูนย์ 12-18 เดือน
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-semibold text-white">
              สาขาของเรา (2 Branches)
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center justify-between gap-2">
                <Link href="/surat" className="hover:text-amber-400 transition-colors">
                  1. ธนพัฒน์แบตเตอรี่ สุราษฎร์ธานี
                </Link>
                <a
                  href="https://www.facebook.com/TNPsurat"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-amber-400"
                >
                  FB <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li className="flex items-center justify-between gap-2">
                <Link href="/nawamin" className="hover:text-sky-400 transition-colors">
                  2. แบตเตอรี่ราคาถูก by ธนพัฒน์แบตเตอรี่ นวมินทร์
                </Link>
                <a
                  href="https://www.facebook.com/TNPbangkok"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-sky-400"
                >
                  FB <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-sm font-semibold text-white">
              ระบบจัดการหลังบ้าน (Branch Admin)
            </h4>
            <div className="flex flex-col gap-2 text-xs text-slate-400">
              <Link
                href="/surat/login"
                className="inline-flex items-center gap-2 hover:text-amber-400 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" /> เข้าสู่ระบบแอดมิน สาขาสุราษฎร์ธานี (/surat/login)
              </Link>
              <Link
                href="/nawamin/login"
                className="inline-flex items-center gap-2 hover:text-sky-400 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" /> เข้าสู่ระบบแอดมิน สาขานวมินทร์ (/nawamin/login)
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} TanapatBattery (ธนพัฒน์แบตเตอรี่). All rights reserved.</span>
          <span>Powered by Next.js + Tailwind + shadcn/ui + Three.js + Embedded SQLite</span>
        </div>
      </div>
    </footer>
  );
}

