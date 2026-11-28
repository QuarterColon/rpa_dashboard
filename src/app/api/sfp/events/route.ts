import { NextResponse } from "next/server";
import { loadAllVendorEvents } from "@/lib/sfp-workbook-loader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(loadAllVendorEvents());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to read workbook";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
