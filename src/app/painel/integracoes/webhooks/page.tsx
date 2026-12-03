import { rotateWebhookSecret, testWebhook } from "@/app/actions/integrations";
import { Badge, Card, Empty, PageHeader, btnGhost } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { requireProducer } from "@/lib/painel";
import { WebhookForm } from "../forms";

const events = [
  ["purchase.approved", "Compra aprovada"],
  ["purchase.refunded", "Compra reembolsada"],
  ["purchase.chargeback", "Contestação (chargeback)"],
  ["subscription.canceled", "Assinatura cancelada"],
  ["test", "Teste"],
];

export default async function Page() {
  const { producer: p } = await requireProducer();
  const deliveries = await db.webhookDelivery.findMany({ where: { producerId: p.id }, orderBy: { createdAt: "desc" }, take: 30 });

  return (
    <div className="space-y-6">
      <PageHeader title="Webhooks" subtitle="Envie suas vendas para outros sistemas (CRM, área de membros externa, automações)" />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="space-y-6 p-6">
          <WebhookForm url={p.webhookUrl} />
          {p.webhookSecret && (
            <div className="space-y-2 border-t border-gray-200 pt-5">
              <p className="text-sm font-medium text-gray-700">Chave secreta</p>
              <code className="block break-all rounded-xl bg-gray-50 p-3 text-xs text-gray-700">{p.webhookSecret}</code>
              <p className="text-xs text-gray-500">
                Cada envio tem o cabeçalho <code>X-Signature: sha256=…</code> (HMAC-SHA256 do corpo com esta chave). Confira-o para garantir que veio da plataforma.
              </p>
              <div className="flex gap-2">
                <form action={testWebhook}><button className={btnGhost} disabled={!p.webhookUrl}>Enviar teste</button></form>
                <form action={rotateWebhookSecret}><button className={btnGhost}>Gerar nova chave</button></form>
              </div>
            </div>
          )}
        </Card>
        <Card className="p-5 text-sm">
          <p className="mb-3 font-semibold text-gray-900">Eventos</p>
          <ul className="space-y-2">
            {events.map(([k, v]) => (
              <li key={k}><code className="text-blue-300">{k}</code><span className="block text-gray-500">{v}</span></li>
            ))}
          </ul>
        </Card>
      </div>
      <Card>
        <h2 className="border-b border-gray-200 px-5 py-4 font-semibold text-gray-900">Últimos envios</h2>
        <div className="divide-y divide-gray-200">
          {deliveries.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <span className="text-gray-700"><code className="text-blue-300">{d.event}</code> · {d.createdAt.toLocaleString("pt-BR")}</span>
              <Badge tone={d.ok ? "green" : "red"}>{d.statusCode ? `HTTP ${d.statusCode}` : "Falhou"}</Badge>
            </div>
          ))}
          {deliveries.length === 0 && <Empty>Nenhum envio ainda.</Empty>}
        </div>
      </Card>
    </div>
  );
}
