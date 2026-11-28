import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json(
    {
      error: {
        code: "NOT_SUPPORTED",
        message:
          "ETL history is unavailable in the database-free live-query configuration.",
      },
    },
    { status: 501 },
  );
}
