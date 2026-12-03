import { markDelivered, markShipped } from "@/app/actions/sales";
import { producerRefund } from "@/app/actions/finance";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";

const statusLabel = { PENDING: "Pendente", PAID: "Pago", REFUNDED: "Reembolsado", CANCELED: "Cancelado", CHARGEBACK: "Contestado" };
const methodLabel = { PIX: "Pix", CREDIT_CARD: "Cartão", BOLETO: "Boleto" };

export default async function Page() {
  const user = await requireUser(["PRODUCER"]);
  const orders = await db.order.findMany({
    where: { product: { producerId: user.producer!.id }, status: { not: "CANCELED" } },
    include: { product: true, buyer: true, shipment: true, affiliation: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const toShip = orders.filter((o) => o.status === "PAID" && o.shipment?.status === "WAITING");

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Vendas</h1>

      {toShip.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Para enviar ({toShip.length})</h2>
          {toShip.map((o) => {
            const s = o.shipment!;
            return (
              <div key={o.id} className="rounded-xl border bg-white p-4 text-sm">
                <p className="font-medium">{o.product.title} · {s.service}</p>
                <p className="text-gray-600">
                  {s.recipientName} · {s.address}, {s.addressNumber} {s.complement} · {s.province} · {s.city}/{s.state} · CEP {s.postalCode}
                </p>
                <form action={markShipped.bind(null, o.id)} className="mt-3 flex gap-2">
                  <input name="trackingCode" placeholder="Código de rastreio" required className="flex-1 rounded-lg border px-3 py-2" />
                  <button className="rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white">Marcar como enviado</button>
                </form>
              </div>
            );
          })}
        </section>
      )}

      <section className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2">Data</th>
              <th className="px-4 py-2">Produto</th>
              <th className="px-4 py-2">Comprador</th>
              <th className="px-4 py-2">Pagamento</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2 text-right">Você recebe</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t">
                <td className="px-4 py-2">{o.createdAt.toLocaleDateString("pt-BR")}</td>
                <td className="px-4 py-2">
                  {o.product.title}
                  {o.affiliation && <span className="block text-xs text-gray-500">via {o.affiliation.user.name}</span>}
                </td>
                <td className="px-4 py-2">{o.buyer.name}<span className="block text-xs text-gray-500">{o.buyer.email}</span></td>
                <td className="px-4 py-2">{methodLabel[o.paymentMethod]}{o.installments > 1 ? ` ${o.installments}x` : ""}</td>
                <td className="px-4 py-2">
                  {statusLabel[o.status]}
                  {o.shipment?.trackingCode && <span className="block text-xs text-gray-500">{o.shipment.trackingCode}</span>}
                </td>
                <td className="px-4 py-2 text-right font-medium">{brl(o.producerCents)}</td>
                <td className="space-y-1 px-4 py-2 text-right">
                  {o.status === "PAID" && o.shipment?.status === "POSTED" && (
                    <form action={markDelivered.bind(null, o.id)}>
                      <button className="text-emerald-700">Entregue</button>
                    </form>
                  )}
                  {o.status === "PAID" && (
                    <form action={producerRefund.bind(null, o.id)}>
                      <button className={o.refundRequestedAt ? "font-semibold text-red-600" : "text-gray-500"}>
                        {o.refundRequestedAt ? "Reembolso solicitado · aprovar" : "Reembolsar"}
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-gray-500">Nenhuma venda ainda.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
