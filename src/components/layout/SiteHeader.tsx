import Link from "next/link";
import { BatteryCharging, Lock, MapPin, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SiteHeaderProps {
  currentBranch?: "surat" | "nawamin";
}

export function SiteHeader({ currentBranch }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 shadow-md shadow-amber-500/20">
            <BatteryCharging className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold tracking-tight text-white group-hover:text-amber-400 transition-colors">
              ธนพัฒน์แบตเตอรี่
            </div>
            <div className="text-[11px] text-slate-400 -mt-0.5">
              TanapatBattery • Official Platform
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link
            href="/"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              !currentBranch
                ? "bg-slate-800/90 text-amber-400"
                : "text-slate-300 hover:bg-slate-900 hover:text-white"
            }`}
          >
            หน้าแรก
          </Link>
          <Link
            href="/surat"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-1.5 ${
              currentBranch === "surat"
                ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                : "text-slate-300 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            สาขาสุราษฎร์ธานี
          </Link>
          <Link
            href="/nawamin"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors flex items-center gap-1.5 ${
              currentBranch === "nawamin"
                ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                : "text-slate-300 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-sky-400" />
            สาขานวมินทร์ (กทม.)
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {currentBranch ? (
            <>
              <a href="#booking">
                <Button
                  size="sm"
                  variant={currentBranch === "nawamin" ? "sky" : "default"}
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  จองคิวเปลี่ยนแบต
                </Button>
              </a>
              <Link href={`/${currentBranch}/login`}>
                <Button size="sm" variant="outline">
                  <Lock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Admin สาขา</span>
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/surat">
                <Button size="sm" variant="default">
                  สุราษฎร์ธานี
                </Button>
              </Link>
              <Link href="/nawamin">
                <Button size="sm" variant="sky">
                  นวมินทร์
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

