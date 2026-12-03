import { Badge, Card, Empty, PageHeader, Stat } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl, onlyDigits } from "@/lib/format";
import { methodLabel, requireProducer } from "@/lib/painel";

// Pedidos iniciados e não pagos: Pix/boleto expirados ou cartão recusado
export default async function Page() {
  const { producer } = await requireProducer();
  const cutoff = new Date(Date.now() - 30 * 60 * 1000);
  const orders = await db.order.findMany({
    where: {
      product: { producerId: producer.id },
      OR: [{ status: "CANCELED" }, { status: "PENDING", createdAt: { lt: cutoff } }],
    },
    include: { product: true, buyer: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  // agrupa por comprador + produto, mantendo a tentativa mais recente
  const seen = new Set<string>();
  const unique = orders.filter((o) => {
    const k = `${o.buyerId}:${o.productId}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const recovered = await db.order.count({
    where: { product: { producerId: producer.id }, status: "PAID", buyerId: { in: unique.map((o) => o.buyerId) } },
  });
  const lost = unique.reduce((s, o) => s + o.amountCents, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Carrinhos abandonados" subtitle="Quem começou a compra e não pagou. Entre em contato para recuperar a venda." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Compras não concluídas" value={String(unique.length)} />
        <Stat label="Valor em aberto" value={brl(lost)} />
        <Stat label="Compradores que voltaram a comprar" value={String(recovered)} />
      </div>
      <Card>
        <div className="divide-y divide-gray-200">
          {unique.map((o) => {
            const phone = onlyDigits(o.buyer.phone ?? "");
            const msg = encodeURIComponent(`Olá, ${o.buyer.name.split(" ")[0]}! Vi que você começou a compra de "${o.product.title}". Posso te ajudar a finalizar?`);
            return (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                <div>
                  <p className="font-medium text-gray-900">{o.buyer.name} · {o.product.title}</p>
                  <p className="text-gray-500">
                    {o.buyer.email} · {o.createdAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · {methodLabel[o.paymentMethod]} · {brl(o.amountCents)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={o.status === "PENDING" ? "amber" : "gray"}>{o.status === "PENDING" ? "Não pagou" : "Não aprovado"}</Badge>
                  {phone && (
                    <a href={`https://wa.me/55${phone}?text=${msg}`} target="_blank" className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">
                      WhatsApp
                    </a>
                  )}
                  <a href={`mailto:${o.buyer.email}?subject=${encodeURIComponent(o.product.title)}&body=${msg}`} className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700">
                    E-mail
                  </a>
                </div>
              </div>
            );
          })}
          {unique.length === 0 && <Empty>Nenhuma compra abandonada.</Empty>}
        </div>
      </Card>
    </div>
  );
}
