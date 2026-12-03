import { Card, PageHeader } from "@/components/painel/ui";
import { requireProducer } from "@/lib/painel";
import { InvoiceSettingsForm } from "./form";

export default async function Page() {
  const { producer: p } = await requireProducer();
  return (
    <div className="space-y-6">
      <PageHeader title="Configurações fiscais" subtitle="Dados usados para emitir a NFS-e das suas vendas" />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <InvoiceSettingsForm code={p.nfServiceCode} name={p.nfServiceName} issBp={p.nfIssBp} description={p.nfDescription} auto={p.nfAutoIssue} />
        </Card>
        <Card className="space-y-3 p-5 text-sm text-gray-600">
          <p className="font-semibold text-gray-900">Antes de emitir</p>
          <p>1. Na sua conta Asaas, acesse Notas Fiscais e preencha as informações fiscais (inscrição municipal, regime tributário e certificado, se a prefeitura exigir).</p>
          <p>2. Consulte com seu contador o código do serviço e a alíquota de ISS da sua cidade.</p>
          <p>3. A nota sai em nome da sua empresa, com o valor do produto (sem o frete), para o comprador.</p>
        </Card>
      </div>
    </div>
  );
}
