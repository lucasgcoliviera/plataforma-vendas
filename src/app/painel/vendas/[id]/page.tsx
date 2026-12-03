import Link from "next/link";
import { notFound } from "next/navigation";
import { producerRefund } from "@/app/actions/finance";
import { issueInvoiceForOrder } from "@/app/actions/invoices";
import { Badge, Card, PageHeader, btnGhost } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { methodLabel, orderStatusLabel, requireProducer } from "@/lib/painel";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { producer } = await requireProducer();
  const o = await db.order.findFirst({
    where: { id, product: { producerId: producer.id } },
    include: { product: true, buyer: true, shipment: true, affiliation: { include: { user: true } }, subscription: true, invoice: true },
  });
  if (!o) notFound();

  const rows: [string, number, string?][] = [
    ["Produto", o.amountCents - o.shippingCents],
    ["Frete", o.shippingCents],
    ["Taxa da plataforma", -o.platformFeeCents],
    ["Comissão do afiliado", -o.affiliateCents, o.affiliation?.user.name],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={o.product.title} subtitle={`Pedido ${o.id}`}>
        <Link href="/painel/vendas" className={btnGhost}>Voltar</Link>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-3 font-semibold text-gray-900">Comprador</h2>
            <p className="text-gray-900">{o.buyer.name}</p>
            <p className="text-sm text-gray-500">{o.buyer.email} · {o.buyer.phone} · {o.buyer.cpfCnpj}</p>
            {o.utmSource && <p className="mt-2 text-sm text-gray-500">Origem: {o.utmSource}{o.utmCampaign ? ` / ${o.utmCampaign}` : ""}</p>}
          </Card>
          {o.shipment && (
            <Card className="p-5 text-sm">
              <h2 className="mb-3 font-semibold text-gray-900">Entrega</h2>
              <p className="text-gray-700">{o.shipment.recipientName} · {o.shipment.address}, {o.shipment.addressNumber} {o.shipment.complement}</p>
              <p className="text-gray-700">{o.shipment.province} · {o.shipment.city}/{o.shipment.state} · CEP {o.shipment.postalCode}</p>
              <p className="mt-2 text-gray-500">{o.shipment.service} · {o.shipment.trackingCode ? `Rastreio ${o.shipment.trackingCode}` : "Ainda não enviado"}</p>
            </Card>
          )}
          <Card className="p-5 text-sm">
            <h2 className="mb-3 font-semibold text-gray-900">Linha do tempo</h2>
            <ul className="space-y-2 text-gray-700">
              <li>Pedido criado · {o.createdAt.toLocaleString("pt-BR")}</li>
              {o.paidAt && <li>Pagamento aprovado · {o.paidAt.toLocaleString("pt-BR")}</li>}
              {o.refundRequestedAt && <li>Reembolso solicitado · {o.refundRequestedAt.toLocaleString("pt-BR")}</li>}
              {["REFUNDED", "CHARGEBACK"].includes(o.status) && <li>{orderStatusLabel[o.status]} · {o.updatedAt.toLocaleString("pt-BR")}</li>}
            </ul>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Valores</h2>
              <Badge tone={o.status === "PAID" ? "blue" : o.status === "PENDING" ? "amber" : "red"}>{orderStatusLabel[o.status]}</Badge>
            </div>
            <dl className="space-y-2 text-sm">
              {rows.filter(([, v]) => v !== 0).map(([k, v, sub]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-gray-500">{k}{sub && <span className="block text-xs">{sub}</span>}</dt>
                  <dd className={v < 0 ? "text-red-400" : "text-gray-900"}>{brl(v)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-gray-200 pt-2 font-semibold">
                <dt className="text-gray-900">Você recebe</dt>
                <dd className="text-blue-400">{brl(o.producerCents)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-gray-500">
              {methodLabel[o.paymentMethod]}{o.installments > 1 ? ` em ${o.installments}x` : ""}{o.subscription ? " · assinatura" : ""}. A taxa do Asaas é descontada proporcionalmente.
            </p>
          </Card>
          {o.status === "PAID" && (
            <Card className="space-y-2 p-5">
              {!o.invoice && (
                <form action={issueInvoiceForOrder.bind(null, o.id)}>
                  <button className="w-full rounded-xl bg-blue-600 py-2 text-sm font-semibold text-white">Emitir nota fiscal</button>
                </form>
              )}
              {o.invoice && <p className="text-sm text-gray-600">Nota fiscal: {o.invoice.status}</p>}
              <form action={producerRefund.bind(null, o.id)}>
                <button className="w-full rounded-xl border border-red-500/40 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10">Reembolsar</button>
              </form>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
