import { NextRequest, NextResponse } from "next/server";
import { listWorkItems } from "@/lib/a360";
import { z } from "zod";
const schema = z.object({
  queue: z.string().min(1),
  processId: z.string().optional(),
});
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const p = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!p.success)
    return NextResponse.json(
      { error: { code: "INVALID_QUERY", message: "Queue ID is required." } },
      { status: 400 },
    );
  const { id } = await params;
  try {
    const item = (await listWorkItems(p.data.queue, p.data.processId)).find(
      (x) => x.id === id,
    );
    return item
      ? NextResponse.json({ data: item })
      : NextResponse.json(
          {
            error: {
              code: "NOT_FOUND",
              message: "Work item not found in the selected queue.",
            },
          },
          { status: 404 },
        );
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
