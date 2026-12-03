import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { asaasConfigured, getPixQrCode } from "@/lib/asaas";
import { brl } from "@/lib/format";
import { AutoRefresh, CopyButton } from "./auto-refresh";
import { Pixels } from "@/components/pixels";

export const metadata = { title: "Seu pedido", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { product: { include: { producer: true } } } });
  if (!order) notFound();

  const pending = order.status === "PENDING";
  const pix =
    pending && order.paymentMethod === "PIX" && order.asaasPaymentId && asaasConfigured()
      ? await getPixQrCode(order.asaasPaymentId).catch(() => null)
      : null;

  return (
    <div className="mx-auto max-w-lg space-y-6 rounded-xl border bg-card p-6 text-center">
      {pending && <AutoRefresh />}
      {order.status === "PAID" && <Pixels ids={order.product.producer} event={{ name: "Purchase", value: order.amountCents / 100, id: order.id }} />}
      <h1 className="text-2xl font-bold">
        {order.status === "PAID" ? "Pagamento aprovado!" : pending ? "Aguardando pagamento" : "Pedido não concluído"}
      </h1>
      <p className="text-gray-600">
        {order.product.title} · {brl(order.amountCents)}
      </p>

      {pix && (
        <div className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${pix.encodedImage}`} alt="QR Code Pix" className="mx-auto h-56 w-56" />
          <p className="break-all rounded-lg bg-gray-50 p-3 text-left font-mono text-xs">{pix.payload}</p>
          <CopyButton text={pix.payload} />
        </div>
      )}

      {pending && order.paymentMethod === "BOLETO" && order.bankSlipUrl && (
        <a href={order.bankSlipUrl} target="_blank" className="block rounded-lg bg-blue-600 py-2.5 font-semibold text-white">
          Abrir boleto
        </a>
      )}

      {pending && order.paymentMethod === "CREDIT_CARD" && <p className="text-gray-600">Estamos confirmando seu pagamento.</p>}

      {order.status === "PAID" && (
        <div className="space-y-3">
          <p className="text-gray-600">
            {order.product.type === "PHYSICAL"
              ? "Seu pedido será enviado em breve. Você receberá o código de rastreio."
              : "Seu acesso já está liberado em Minhas compras."}
          </p>
          <Link href="/minha-conta" className="block rounded-lg bg-blue-600 py-2.5 font-semibold text-white">
            Ir para Minhas compras
          </Link>
        </div>
      )}
    </div>
  );
}
