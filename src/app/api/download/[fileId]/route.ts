import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { activeAccess } from "@/lib/orders";
import { getSession } from "@/lib/session";
import { getDownload } from "@/lib/storage";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { fileId } = await params;

  const file = await db.ebookFile.findUnique({ where: { id: fileId }, include: { product: { include: { producer: true } } } });
  if (!file) return NextResponse.json({ error: "not found" }, { status: 404 });

  const isOwner = file.product.producer.userId === session.userId;
  const enrolled = await db.enrollment.findFirst({
    where: { userId: session.userId, productId: file.productId, ...activeAccess() },
  });
  if (!enrolled && !isOwner && session.role !== "ADMIN") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const dl = await getDownload(file.storageKey, file.fileName);
  if (dl.url) return NextResponse.redirect(dl.url);
  return new NextResponse(new Uint8Array(dl.body!), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(file.fileName)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
