"use client";

import React, { forwardRef, useImperativeHandle, useRef } from "react";
import { Flame } from "lucide-react";

export interface HeatBarHandle {
  updateHeat: (ratio: number, isOverheated: boolean) => void;
}

interface HeatBarProps {
  unlockRatio?: number;
}

const HeatBar = forwardRef<HeatBarHandle, HeatBarProps>(
  ({ unlockRatio = 0.35 }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const clipRef = useRef<HTMLDivElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);
    const iconRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({
      updateHeat(ratio: number, isOverheated: boolean) {
        const clamped = Math.max(0, Math.min(1, ratio));
        const pct = `${(clamped * 100).toFixed(1)}%`;

        if (clipRef.current) {
          clipRef.current.style.width = pct;
          clipRef.current.style.opacity = clamped > 0.01 ? "1" : "0.15";
        }

        if (glowRef.current) {
          if (isOverheated) {
            glowRef.current.style.background =
              "linear-gradient(90deg, #dc2626 0%, #ef4444 55%, #f43f5e 100%)";
            glowRef.current.style.boxShadow = "0 0 12px rgba(239, 68, 68, 0.85)";
          } else {
            glowRef.current.style.background =
              "linear-gradient(90deg, #fde047 0%, #facc15 35%, #f59e0b 58%, #f97316 78%, #ef4444 100%)";
            const glowColor =
              clamped > 0.72
                ? "rgba(239, 68, 68, 0.55)"
                : clamped > 0.45
                ? "rgba(249, 115, 22, 0.45)"
                : "rgba(250, 204, 21, 0.35)";
            glowRef.current.style.boxShadow =
              clamped > 0.05 ? `0 0 8px ${glowColor}` : "none";
          }
        }

        if (containerRef.current) {
          if (isOverheated) {
            containerRef.current.style.borderColor = "rgba(239, 68, 68, 0.65)";
            containerRef.current.style.backgroundColor = "rgba(239, 68, 68, 0.14)";
          } else {
            containerRef.current.style.borderColor = "rgba(255, 255, 255, 0.1)";
            containerRef.current.style.backgroundColor = "rgba(255, 255, 255, 0.06)";
          }
        }

        if (iconRef.current) {
          iconRef.current.style.color = isOverheated
            ? "#f87171"
            : clamped > 0.65
            ? "#fb923c"
            : "#facc15";
        }
      },
    }));

    return (
      <div
        ref={containerRef}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/[0.06] border border-white/10 transition-colors duration-150"
        title="Weapon Heat — cools continuously; overheats at 100% until dropping back to yellow"
      >
        <div ref={iconRef} className="text-yellow-400 shrink-0 transition-colors">
          <Flame className="w-3 h-3" />
        </div>

        <div className="relative w-14 sm:w-16 h-2 rounded-xs bg-black/50 border border-white/10 overflow-hidden">
          <div
            ref={clipRef}
            className="relative h-full overflow-hidden rounded-xs transition-[opacity] duration-100"
            style={{ width: "0%", opacity: 0.15 }}
          >
            <div
              ref={glowRef}
              className="h-full w-14 sm:w-16 rounded-xs"
              style={{
                background:
                  "linear-gradient(90deg, #fde047 0%, #facc15 35%, #f59e0b 58%, #f97316 78%, #ef4444 100%)",
              }}
            />
          </div>

          <div
            className="absolute top-0 bottom-0 w-px bg-white/45 pointer-events-none"
            style={{ left: `${Math.round(unlockRatio * 100)}%` }}
          />
        </div>
      </div>
    );
  }
);

HeatBar.displayName = "HeatBar";

export default HeatBar;
