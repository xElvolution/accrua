"use client";
import { useCallback, useEffect, useState } from "react";
import type { OverviewData } from "@/lib/types";

export function useOverview(intervalMs = 12000) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/overview", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "read failed");
      setData(j);
      setError(null);
      return j as OverviewData;
    } catch (e) {
      setError(e instanceof Error ? e.message : "read failed");
      return null;
    }
  }, []);
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, intervalMs);
    return () => clearInterval(t);
  }, [refresh, intervalMs]);
  return { data, error, refresh };
}
