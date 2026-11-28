import { NextRequest, NextResponse } from "next/server";
import { listWorkItems, listQueues } from "@/lib/a360";
import { z } from "zod";
const schema = z.object({
  q: z.string().max(100).optional(),
  queue: z.string().min(1),
  processId: z.string().optional(),
  status: z.string().optional(),
});
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+@\-]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
};
export async function GET(req: NextRequest) {
  const p = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!p.success)
    return NextResponse.json(
      {
        error: {
          code: "INVALID_QUERY",
          message: "Queue ID is required for export.",
        },
      },
      { status: 400 },
    );
  try {
    const [items, queues] = await Promise.all([
      listWorkItems(p.data.queue, p.data.processId),
      listQueues(),
    ]);
    const rows = items
      .filter(
        (x) =>
          (!p.data.q || x.id.toLowerCase().includes(p.data.q.toLowerCase())) &&
          (!p.data.status || x.status === p.data.status),
      )
      .map((x) => [
        queues.find((q) => q.id === x.queueId)?.name ?? x.queueId,
        x.id,
        x.createdOn,
        x.startTime,
        x.endTime,
        x.status,
        x.totalPausedTime,
      ]);
    const lines = [
      [
        "queue",
        "work_item_id",
        "created_on",
        "start_time",
        "end_time",
        "status",
        "total_paused_time",
      ],
      ...rows,
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n");
    return new NextResponse(lines, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="a360-work-items.csv"',
      },
    });
  } catch (e) {
    return NextResponse.json(
      {
        error: {
          code: "A360_ERROR",
          message: e instanceof Error ? e.message : "A360 export failed.",
        },
      },
      { status: 502 },
    );
  }
}
