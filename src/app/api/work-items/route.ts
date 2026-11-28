import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listWorkItems } from "@/lib/a360";
const schema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().max(100).optional(),
  queue: z.string().min(1),
  processId: z.string().optional(),
  status: z.string().optional(),
});
export async function GET(req: NextRequest) {
  const parsed = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success)
    return NextResponse.json(
      {
        error: {
          code: "INVALID_QUERY",
          message: "A valid queue ID and pagination filters are required.",
        },
      },
      { status: 400 },
    );
  const p = parsed.data;
  try {
    let rows = await listWorkItems(p.queue, p.processId);
    if (p.q)
      rows = rows.filter((x) =>
        x.id.toLowerCase().includes(p.q!.toLowerCase()),
      );
    if (p.status) rows = rows.filter((x) => x.status === p.status);
    return NextResponse.json({
      data: rows.slice((p.page - 1) * p.pageSize, p.page * p.pageSize),
      page: p.page,
      pageSize: p.pageSize,
      total: rows.length,
    });
  } catch (e) {
    return NextResponse.json(
      {
        error: {
          code: "A360_ERROR",
          message:
            e instanceof Error ? e.message : "A360 work-item request failed.",
        },
      },
      { status: 502 },
    );
  }
}
