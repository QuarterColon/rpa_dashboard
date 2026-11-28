import { NextRequest, NextResponse } from "next/server";
export async function POST(req: NextRequest) {
  const key = process.env.ADMIN_API_KEY;
  if (!key || req.headers.get("authorization") !== `Bearer ${key}`)
    return NextResponse.json(
      {
        error: { code: "FORBIDDEN", message: "Administrator access required." },
      },
      { status: 403 },
    );
  return NextResponse.json(
    {
      error: {
        code: "SCHEDULER_REQUIRED",
        message:
          "Configure an authenticated worker queue or external scheduler.",
      },
    },
    { status: 503 },
  );
}
