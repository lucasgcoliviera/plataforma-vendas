import Link from "next/link";
import { issuePendingInvoices, retryInvoice } from "@/app/actions/invoices";
import { Badge, Card, Empty, PageHeader, Stat, btn } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { requireProducer } from "@/lib/painel";

const statusInfo: Record<string, { label: string; tone: "blue" | "amber" | "red" | "gray" | "green" }> = {
  SCHEDULED: { label: "Agendada", tone: "amber" },
  SYNCHRONIZED: { label: "Enviada à prefeitura", tone: "amber" },
  AUTHORIZED: { label: "Emitida", tone: "green" },
  PROCESSING_CANCELLATION: { label: "Cancelando", tone: "amber" },
  CANCELED: { label: "Cancelada", tone: "gray" },
  CANCELLATION_DENIED: { label: "Cancelamento negado", tone: "red" },
  ERROR: { label: "Erro", tone: "red" },
};

export default async function Page() {
  const { producer } = await requireProducer();
  const [invoices, pending] = await Promise.all([
    db.invoice.findMany({ where: { producerId: producer.id }, orderBy: { createdAt: "desc" }, take: 200 }),
    db.order.count({ where: { status: "PAID", product: { producerId: producer.id }, invoice: null } }),
  ]);
  const authorized = invoices.filter((i) => i.status === "AUTHORIZED");
  const configured = !!producer.nfServiceCode;

  return (
    <div className="space-y-6">
      <PageHeader title="Notas fiscais" subtitle="NFS-e emitidas pela sua conta Asaas para cada venda">
        {configured && pending > 0 && (
          <form action={issuePendingInvoices}>
            <button className={btn}>Emitir {pending} pendentes</button>
          </form>
        )}
      </PageHeader>

      {!configured && (
        <Card className="border-amber-500/30 p-5">
          <p className="font-medium text-amber-300">Configure seus dados fiscais para emitir notas.</p>
          <p className="mt-1 text-sm text-gray-500">
            Você precisa do código do serviço municipal e da alíquota de ISS. Também é preciso ativar a emissão de notas na sua conta Asaas.
          </p>
          <Link href="/painel/nota-fiscal/configuracoes" className={`${btn} mt-3 inline-block`}>Configurar agora</Link>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Notas emitidas" value={String(authorized.length)} />
        <Stat label="Valor faturado em notas" value={brl(authorized.reduce((s, i) => s + i.valueCents, 0))} />
        <Stat label="Vendas sem nota" value={String(pending)} tone={pending ? "down" : undefined} hint={producer.nfAutoIssue ? "emissão automática ligada" : "emissão automática desligada"} />
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs tracking-wide text-gray-500 uppercase">
            <tr className="border-b border-gray-200">
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Tomador</th>
              <th className="px-4 py-3">Descrição</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Valor</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {invoices.map((i) => {
              const s = statusInfo[i.status] ?? { label: i.status, tone: "gray" as const };
              return (
                <tr key={i.id}>
                  <td className="px-4 py-3 text-gray-600">{i.createdAt.toLocaleDateString("pt-BR")}</td>
                  <td className="px-4 py-3 text-gray-900">{i.customerName}</td>
                  <td className="px-4 py-3 text-gray-600">{i.description}{i.error && <span className="block text-xs text-red-400">{i.error}</span>}</td>
                  <td className="px-4 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{brl(i.valueCents)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {i.pdfUrl && <a href={i.pdfUrl} target="_blank" className="mr-3 text-blue-400 hover:underline">PDF</a>}
                    {i.status !== "AUTHORIZED" && i.status !== "CANCELED" && (
                      <form action={retryInvoice.bind(null, i.id)} className="inline">
                        <button className="text-gray-500 hover:text-gray-800">{i.status === "ERROR" ? "Tentar de novo" : "Atualizar"}</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {invoices.length === 0 && <Empty>Nenhuma nota emitida ainda.</Empty>}
      </Card>
    </div>
  );
}
