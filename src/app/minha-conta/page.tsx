import Link from "next/link";
import { buyerRefund } from "@/app/actions/finance";
import { buyerCancelSubscription } from "@/app/actions/subscriptions";
import { cycleLabel } from "@/lib/painel";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { activeAccess } from "@/lib/orders";
import { brl } from "@/lib/format";
import { productTypeLabel } from "@/lib/labels";

const orderStatus = { PENDING: "Aguardando pagamento", PAID: "Pago", REFUNDED: "Reembolsado", CANCELED: "Cancelado", CHARGEBACK: "Contestado" };
const shipStatus = { WAITING: "Preparando envio", POSTED: "Enviado", DELIVERED: "Entregue" };

export default async function Page() {
  const user = await requireUser();
  const subscriptions = await db.subscription.findMany({
    where: { buyerId: user.id, asaasSubscriptionId: { not: null } },
    include: { product: true },
    orderBy: { createdAt: "desc" },
  });
  const [enrollments, orders] = await Promise.all([
    db.enrollment.findMany({
      where: { userId: user.id, ...activeAccess() },
      include: { product: { include: { producer: true, ebookFiles: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.order.findMany({
      where: { buyerId: user.id },
      include: { product: true, shipment: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-bold">Meus conteúdos</h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enrollments.map(({ product }) => (
            <div key={product.id} className="flex flex-col rounded-xl border bg-card p-4">
              <span className="text-xs font-semibold text-blue-400">{productTypeLabel[product.type]}</span>
              <p className="mt-1 font-semibold">{product.title}</p>
              <p className="mb-4 text-sm text-gray-500">{product.producer.displayName}</p>
              <div className="mt-auto space-y-2">
                {product.type === "COURSE" && (
                  <Link href={`/aprender/${product.id}`} className="block rounded-lg bg-blue-600 py-2 text-center font-semibold text-white">
                    Assistir
                  </Link>
                )}
                {product.type === "EBOOK" &&
                  product.ebookFiles.map((f) => (
                    <a key={f.id} href={`/api/download/${f.id}`} className="block rounded-lg border py-2 text-center text-sm font-medium">
                      Baixar {f.fileName}
                    </a>
                  ))}
              </div>
            </div>
          ))}
          {enrollments.length === 0 && <p className="text-gray-500">Você ainda não tem cursos ou e-books.</p>}
        </div>
      </section>

      {subscriptions.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Assinaturas</h2>
          <div className="divide-y rounded-xl border bg-card">
            {subscriptions.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{s.product.title}</p>
                  <p className="text-gray-500">
                    {brl(s.valueCents)} · {cycleLabel[s.cycle]} ·{" "}
                    {s.status === "ACTIVE"
                      ? `próxima cobrança em ${s.nextDueDate?.toLocaleDateString("pt-BR")}`
                      : s.status === "OVERDUE"
                        ? "pagamento em atraso"
                        : `cancelada em ${s.canceledAt?.toLocaleDateString("pt-BR")}`}
                  </p>
                </div>
                {s.status !== "CANCELED" && (
                  <form action={buyerCancelSubscription.bind(null, s.id)}>
                    <button className="text-gray-500 hover:text-red-400">Cancelar assinatura</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Pedidos</h2>
        <div className="divide-y rounded-xl border bg-card">
          {orders.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{o.product.title}</p>
                <p className="text-gray-500">
                  {o.createdAt.toLocaleDateString("pt-BR")} · {orderStatus[o.status]}
                  {o.shipment && o.status === "PAID" && ` · ${shipStatus[o.shipment.status]}`}
                  {o.shipment?.trackingCode && ` · Rastreio: ${o.shipment.trackingCode}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{brl(o.amountCents)}</span>
                {o.status === "PENDING" && (
                  <Link href={`/pedido/${o.publicToken}`} className="text-blue-400">Pagar</Link>
                )}
                {o.status === "PAID" &&
                  (o.refundRequestedAt ? (
                    <span className="text-gray-500">Reembolso solicitado</span>
                  ) : (
                    <form action={buyerRefund.bind(null, o.id)}>
                      <button className="text-gray-500 hover:text-red-400">Pedir reembolso</button>
                    </form>
                  ))}
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="px-4 py-6 text-center text-gray-500">Nenhum pedido.</p>}
        </div>
      </section>
    </div>
  );
}
