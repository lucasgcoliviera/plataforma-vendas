import Link from "next/link";
import { producerRefund } from "@/app/actions/finance";
import { Badge, Card, Empty, PageHeader, Stat } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { requireProducer } from "@/lib/painel";

export default async function Page() {
  const { producer } = await requireProducer();
  const mine = { product: { producerId: producer.id } };
  const [requests, done, paidCount] = await Promise.all([
    db.order.findMany({ where: { ...mine, status: "PAID", refundRequestedAt: { not: null } }, include: { product: true, buyer: true }, orderBy: { refundRequestedAt: "asc" } }),
    db.order.findMany({ where: { ...mine, status: { in: ["REFUNDED", "CHARGEBACK"] } }, include: { product: true, buyer: true }, orderBy: { updatedAt: "desc" }, take: 100 }),
    db.order.count({ where: { ...mine, status: { in: ["PAID", "REFUNDED", "CHARGEBACK"] } } }),
  ]);
  const rate = paidCount ? ((done.length / paidCount) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      <PageHeader title="Reembolsos" subtitle="Pedidos de reembolso e estornos" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Solicitações abertas" value={String(requests.length)} tone={requests.length ? "down" : undefined} />
        <Stat label="Reembolsados / contestados" value={String(done.length)} />
        <Stat label="Taxa de reembolso" value={`${rate}%`} hint="sobre vendas aprovadas" />
      </div>

      <Card>
        <h2 className="border-b border-gray-200 px-5 py-4 font-semibold text-gray-900">Aguardando sua decisão</h2>
        <div className="divide-y divide-gray-200">
          {requests.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
              <div>
                <Link href={`/painel/vendas/${o.id}`} className="font-medium text-gray-900 hover:text-blue-400">{o.product.title}</Link>
                <p className="text-gray-500">{o.buyer.name} · pedido em {o.refundRequestedAt!.toLocaleDateString("pt-BR")} · {brl(o.amountCents)}</p>
              </div>
              <form action={producerRefund.bind(null, o.id)}>
                <button className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500">Aprovar reembolso</button>
              </form>
            </div>
          ))}
          {requests.length === 0 && <Empty>Nenhuma solicitação aberta.</Empty>}
        </div>
      </Card>

      <Card>
        <h2 className="border-b border-gray-200 px-5 py-4 font-semibold text-gray-900">Histórico</h2>
        <div className="divide-y divide-gray-200">
          {done.map((o) => (
            <div key={o.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="text-gray-700">{o.product.title} · {o.buyer.name}</span>
              <span className="flex items-center gap-3">
                <Badge tone="red">{o.status === "REFUNDED" ? "Reembolsado" : "Contestado"}</Badge>
                <span className="font-medium text-gray-900">{brl(o.amountCents)}</span>
              </span>
            </div>
          ))}
          {done.length === 0 && <Empty>Nenhum reembolso.</Empty>}
        </div>
      </Card>
    </div>
  );
}
