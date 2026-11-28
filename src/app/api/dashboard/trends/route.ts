import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listWorkItems } from "@/lib/a360";
const query = z.object({
  queue: z.string().min(1),
  processId: z.string().optional(),
});
export async function GET(req: NextRequest) {
  const p = query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!p.success)
    return NextResponse.json(
      { error: { code: "INVALID_QUERY", message: "Queue ID is required." } },
      { status: 400 },
    );
  try {
    const items = await listWorkItems(p.data.queue, p.data.processId),
      groups = new Map<
        string,
        { date: string; total: number; completed: number; failed: number }
      >();
    for (const x of items) {
      if (!x.createdOn) continue;
      const date = x.createdOn.slice(0, 10),
        g = groups.get(date) ?? { date, total: 0, completed: 0, failed: 0 };
      g.total++;
      if (x.status === "completed") g.completed++;
      if (x.status === "failed") g.failed++;
      groups.set(date, g);
    }
    return NextResponse.json({
      data: [...groups.values()].sort((a, b) => a.date.localeCompare(b.date)),
    });
  } catch (e) {
    return NextResponse.json(
      {
        error: {
          code: "A360_ERROR",
          message:
            e instanceof Error ? e.message : "A360 trend request failed.",
        },
      },
      { status: 502 },
    );
  }
}
