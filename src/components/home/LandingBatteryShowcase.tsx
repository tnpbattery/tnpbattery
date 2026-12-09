"use client";

import React, { useState } from "react";
import { Battery3DViewer } from "@/components/three/Battery3DViewer";
import type { Battery } from "@/lib/types";

interface LandingBatteryShowcaseProps {
  batteries: Battery[];
}

export function LandingBatteryShowcase({
  batteries,
}: LandingBatteryShowcaseProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const current = batteries[selectedIndex] ?? null;

  return (
    <div className="space-y-3">
      <Battery3DViewer
        battery={current}
        heightClassName="h-[360px] sm:h-[400px]"
      />
      {batteries.length > 1 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {batteries.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                idx === selectedIndex
                  ? "border-amber-500/70 bg-amber-500/15 text-white"
                  : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: b.top_color }}
                />
                <span className="text-[11px] font-bold truncate">{b.brand}</span>
              </div>
              <div className="text-[11px] text-slate-300 truncate mt-0.5">
                {b.battery_type} • {b.capacity_ah}Ah
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

