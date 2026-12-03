import { markDelivered, markShipped } from "@/app/actions/sales";
import { Badge, Card, Empty, PageHeader, input } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { requireProducer } from "@/lib/painel";

const shipLabel = { WAITING: "Aguardando envio", POSTED: "Enviado", DELIVERED: "Entregue" } as const;

export default async function Page() {
  const { producer } = await requireProducer();
  const orders = await db.order.findMany({
    where: { status: "PAID", product: { producerId: producer.id }, shipment: { isNot: null } },
    include: { product: true, buyer: true, shipment: true },
    orderBy: { paidAt: "desc" },
    take: 200,
  });
  const waiting = orders.filter((o) => o.shipment!.status === "WAITING");
  const others = orders.filter((o) => o.shipment!.status !== "WAITING");

  return (
    <div className="space-y-6">
      <PageHeader title="Envios" subtitle={`${waiting.length} pedidos aguardando postagem`} />
      <div className="space-y-3">
        {waiting.map((o) => {
          const s = o.shipment!;
          return (
            <Card key={o.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="text-sm">
                  <p className="font-semibold text-gray-900">{o.product.title}</p>
                  <p className="text-gray-500">Pago em {o.paidAt?.toLocaleDateString("pt-BR")} · {s.service ?? "Frete"}</p>
                </div>
                <Badge tone="amber">{shipLabel[s.status]}</Badge>
              </div>
              <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
                <p className="font-medium text-gray-900">{s.recipientName}</p>
                <p>{s.address}, {s.addressNumber} {s.complement}</p>
                <p>{s.province} · {s.city}/{s.state} · CEP {s.postalCode}</p>
                <p className="text-gray-500">{o.buyer.email} · {o.buyer.phone}</p>
              </div>
              <form action={markShipped.bind(null, o.id)} className="mt-3 flex flex-wrap gap-2">
                <input name="trackingCode" placeholder="Código de rastreio" required minLength={5} className={`${input} flex-1`} />
                <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Marcar como enviado</button>
              </form>
            </Card>
          );
        })}
        {waiting.length === 0 && <Card><Empty>Nenhum pedido aguardando envio.</Empty></Card>}
      </div>

      <h2 className="text-lg font-semibold text-gray-900">Enviados</h2>
      <Card>
        <div className="divide-y divide-gray-200">
          {others.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <div>
                <p className="font-medium text-gray-900">{o.product.title} · {o.shipment!.recipientName}</p>
                <p className="text-gray-500">Rastreio: {o.shipment!.trackingCode}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={o.shipment!.status === "DELIVERED" ? "green" : "blue"}>{shipLabel[o.shipment!.status]}</Badge>
                {o.shipment!.status === "POSTED" && (
                  <form action={markDelivered.bind(null, o.id)}>
                    <button className="text-blue-400 hover:underline">Marcar entregue</button>
                  </form>
                )}
              </div>
            </div>
          ))}
          {others.length === 0 && <Empty>Nenhum envio ainda.</Empty>}
        </div>
      </Card>
    </div>
  );
}
