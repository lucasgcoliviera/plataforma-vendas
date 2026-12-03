import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { methodLabel, orderStatusLabel } from "@/lib/painel";
import { salesWhere } from "@/lib/sales-query";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // evita injeção de fórmula em planilhas
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};
const money = (c: number) => (c / 100).toFixed(2).replace(".", ",");

export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user?.producer) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const f = Object.fromEntries(req.nextUrl.searchParams);
  const orders = await db.order.findMany({
    where: salesWhere(user.producer.id, f),
    include: { product: true, buyer: true, affiliation: { include: { user: true } }, shipment: true },
    orderBy: { createdAt: "desc" },
    take: 10000,
  });
  const header = ["ID", "Data", "Produto", "Comprador", "E-mail", "Pagamento", "Parcelas", "Status", "Valor bruto", "Frete", "Taxa plataforma", "Comissão afiliado", "Afiliado", "Você recebe", "Rastreio", "UTM origem"];
  const rows = orders.map((o) => [
    o.id,
    o.createdAt.toLocaleString("pt-BR"),
    o.product.title,
    o.buyer.name,
    o.buyer.email,
    methodLabel[o.paymentMethod],
    o.installments,
    orderStatusLabel[o.status],
    money(o.amountCents),
    money(o.shippingCents),
    money(o.platformFeeCents),
    money(o.affiliateCents),
    o.affiliation?.user.name ?? "",
    money(o.producerCents),
    o.shipment?.trackingCode ?? "",
    o.utmSource ?? "",
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vendas-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
