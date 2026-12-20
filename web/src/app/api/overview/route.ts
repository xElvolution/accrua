import { NextResponse } from "next/server";
import { readOverview } from "@/lib/chain";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await readOverview();
    return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "read failed" },
      { status: 502 },
    );
  }
}
