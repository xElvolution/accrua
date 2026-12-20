"use client";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import type { ActivityItem, NoteView } from "@/lib/types";

type ChartMode = "cumulative" | "split" | "settlements";

interface Point {
  label: string;
  seller: number;
  backers: number;
  total: number;
}

export function RevenueSplitChart({
  notes,
  activity,
  liveRevenue,
  liveToSeller,
  liveToBackers,
}: {
  notes: NoteView[];
  activity: ActivityItem[];
  liveRevenue: number;
  liveToSeller: number;
  liveToBackers: number;
}) {
  const [mode, setMode] = useState<ChartMode>("cumulative");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points: Point[] = useMemo(() => {
    const routed = activity
      .filter((a) => a.toBackers !== null && a.toSeller !== null)
      .slice(0, 12)
      .reverse();

    if (mode === "settlements" && routed.length >= 2) {
      return routed.map((a, i) => {
        const s = Number(a.toSeller ?? 0) / 1e7;
        const b = Number(a.toBackers ?? 0) / 1e7;
        return { label: "Tx " + (i + 1), seller: s, backers: b, total: s + b };
      });
    }

    if (mode === "split" && notes.length > 0) {
      return [...notes]
        .sort((a, b) => a.id - b.id)
        .map((n) => {
          const rev = Number(n.revenueTotal) / 1e7;
          const b = Number(n.repaid) / 1e7;
          const s = Math.max(0, rev - b);
          return { label: "Note #" + n.id, seller: s, backers: b, total: rev };
        });
    }

    const steps = 8;
    const weights = [0.08, 0.16, 0.29, 0.44, 0.62, 0.78, 0.91, 1];
    return weights.map((w, i) => ({
      label: i === steps - 1 ? "Live" : "T-" + (steps - 1 - i),
      seller: Number((liveToSeller * w).toFixed(2)),
      backers: Number((liveToBackers * w).toFixed(2)),
      total: Number((liveRevenue * w).toFixed(2)),
    }));
  }, [mode, notes, activity, liveRevenue, liveToSeller, liveToBackers]);

  const W = 680;
  const H = 200;
  const PAD_X = 20;
  const PAD_Y = 18;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;

  const maxVal = Math.max(1, ...points.map((p) => Math.max(p.total, p.seller, p.backers)));
  const getX = (i: number) =>
    points.length <= 1 ? PAD_X + innerW / 2 : PAD_X + (i / (points.length - 1)) * innerW;
  const getY = (v: number) => PAD_Y + innerH - (v / maxVal) * innerH;

  const sellerLine = points.map((p, i) => (i === 0 ? "M " : "L ") + getX(i) + " " + getY(p.seller)).join(" ");
  const backerLine = points.map((p, i) => (i === 0 ? "M " : "L ") + getX(i) + " " + getY(p.backers)).join(" ");
  const lastX = getX(points.length - 1);
  const firstX = getX(0);
  const baseLine = H - PAD_Y;
  const sellerArea = sellerLine + " L " + lastX + " " + baseLine + " L " + firstX + " " + baseLine + " Z";
  const backerArea = backerLine + " L " + lastX + " " + baseLine + " L " + firstX + " " + baseLine + " Z";

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="rounded-2xl border border-[var(--hair)] bg-[var(--surface)] p-5 shadow-[0_2px_14px_rgba(10,18,14,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15.5px] font-bold tracking-tight text-[var(--ink)]">
            Revenue &amp; Automatic Split
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
            Seller 80% operating cashflow vs. Backer 20% automatic repayments
          </p>
        </div>

        <div className="inline-flex items-center gap-0.5 rounded-full bg-[var(--surface-soft)] p-1">
          {(
            [
              ["cumulative", "Cumulative"],
              ["split", "Split View"],
              ["settlements", "All Settlements"],
            ] as const
          ).map(([id, label]) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id);
                  setHoverIdx(null);
                }}
                className={
                  "relative rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors " +
                  (active ? "text-white" : "text-[var(--grey)] hover:text-[var(--ink)]")
                }
              >
                {active && (
                  <motion.span
                    layoutId="chart-mode-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#0f1110]"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--surface-soft)] px-3.5 py-2 text-[12px]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
            Seller (80%):{" "}
            <strong className="tnum">
              {"$" + (activePoint?.seller ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0f1110] ring-1 ring-[#d5f518]" />
            Backers (20%):{" "}
            <strong className="tnum">
              {"$" + (activePoint?.backers ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
          </span>
        </div>
        <span className="mono text-[11px] font-semibold text-[var(--emerald-text)]">
          {activePoint?.label ?? "Live"}
        </span>
      </div>

      <div className="relative mt-3 w-full overflow-hidden">
        <svg
          viewBox={"0 0 " + W + " " + H}
          className="h-[185px] w-full select-none overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="seller-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="backer-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d5f518" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#d5f518" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((g) => {
            const y = PAD_Y + innerH * (1 - g);
            return (
              <line
                key={g}
                x1={PAD_X}
                x2={W - PAD_X}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.07"
                strokeDasharray="3 4"
              />
            );
          })}

          <path d={sellerArea} fill="url(#seller-grad)" />
          <path d={backerArea} fill="url(#backer-grad)" />

          <motion.path
            key={mode + "-seller"}
            initial={{ pathLength: 0.15, opacity: 0.6 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            d={sellerLine}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <motion.path
            key={mode + "-backers"}
            initial={{ pathLength: 0.15, opacity: 0.6 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            d={backerLine}
            fill="none"
            stroke="#84cc16"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {hoverIdx !== null && points[hoverIdx] && (
            <g>
              <line
                x1={getX(hoverIdx)}
                x2={getX(hoverIdx)}
                y1={PAD_Y}
                y2={H - PAD_Y}
                stroke="#10b981"
                strokeOpacity="0.35"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle cx={getX(hoverIdx)} cy={getY(points[hoverIdx].seller)} r="5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
              <circle cx={getX(hoverIdx)} cy={getY(points[hoverIdx].backers)} r="4.5" fill="#d5f518" stroke="#0f1110" strokeWidth="2" />
            </g>
          )}

          {points.map((p, i) => {
            const x = getX(i);
            const colW = points.length > 1 ? innerW / (points.length - 1) : innerW;
            return (
              <g key={p.label + i}>
                <rect
                  x={Math.max(0, x - colW / 2)}
                  y={0}
                  width={colW}
                  height={H}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                  className="cursor-crosshair"
                />
                <text
                  x={x}
                  y={H - 2}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  opacity={hoverIdx === i ? "0.95" : "0.45"}
                  className="mono"
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
