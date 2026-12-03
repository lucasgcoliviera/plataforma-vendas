import { Badge, Card, PageHeader } from "@/components/painel/ui";
import { requireProducer } from "@/lib/painel";
import { PixelsForm } from "./forms";

export default async function Page() {
  const { producer: p } = await requireProducer();
  const list = [
    ["Meta Pixel", p.fbPixelId],
    ["Google Analytics / Ads", p.gaMeasurementId],
    ["TikTok Pixel", p.tiktokPixelId],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader title="Pixels de rastreamento" subtitle="Meça suas campanhas: os eventos são disparados nas páginas dos seus produtos" />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="p-6">
          <PixelsForm fb={p.fbPixelId} ga={p.gaMeasurementId} tt={p.tiktokPixelId} />
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <p className="mb-3 font-semibold text-gray-900">Status</p>
            <ul className="space-y-2 text-sm">
              {list.map(([name, id]) => (
                <li key={name} className="flex items-center justify-between">
                  <span className="text-gray-700">{name}</span>
                  <Badge tone={id ? "green" : "gray"}>{id ? "Ativo" : "Desligado"}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="space-y-2 p-5 text-sm text-gray-600">
            <p className="font-semibold text-gray-900">Eventos enviados</p>
            <p><b className="text-gray-800">PageView / ViewContent</b> na página de vendas</p>
            <p><b className="text-gray-800">InitiateCheckout</b> ao abrir o checkout</p>
            <p><b className="text-gray-800">Purchase</b> quando o pagamento é aprovado, com o valor</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
