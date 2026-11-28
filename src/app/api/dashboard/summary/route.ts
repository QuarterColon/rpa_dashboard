import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listWorkItems } from "@/lib/a360";
import { summarize } from "@/lib/metrics";
const query = z.object({
  queue: z.string().min(1),
  processId: z.string().optional(),
  status: z.string().optional(),
});
export async function GET(req: NextRequest) {
  const p = query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!p.success)
    return NextResponse.json(
      { error: { code: "INVALID_QUERY", message: "Queue ID is required." } },
      { status: 400 },
    );
  try {
    let items = await listWorkItems(p.data.queue, p.data.processId);
    if (p.data.status) items = items.filter((x) => x.status === p.data.status);
    return NextResponse.json({
      data: summarize(
        items.map((x) => ({
          status: x.status,
          pickupAt: x.createdOn,
          startedAt: x.startTime,
          endedAt: x.endTime,
        })),
      ),
    });
  } catch (e) {
    return NextResponse.json(
      {
        error: {
          code: "A360_ERROR",
          message:
            e instanceof Error ? e.message : "A360 summary request failed.",
        },
      },
      { status: 502 },
    );
  }
}
