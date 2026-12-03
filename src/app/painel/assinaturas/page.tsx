import Link from "next/link";
import { producerCancelSubscription } from "@/app/actions/subscriptions";
import { Badge, Card, Empty, PageHeader, Stat, btn, input } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { cycleLabel, methodLabel, requireProducer } from "@/lib/painel";

const months: Record<string, number> = { MONTHLY: 1, QUARTERLY: 3, SEMIANNUALLY: 6, YEARLY: 12 };
const statusInfo = {
  ACTIVE: { label: "Ativa", tone: "blue" as const },
  OVERDUE: { label: "Em atraso", tone: "amber" as const },
  CANCELED: { label: "Cancelada", tone: "gray" as const },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { producer } = await requireProducer();
  const f = await searchParams;
  const base = { product: { producerId: producer.id } };
  const status = f.status && f.status in statusInfo ? (f.status as keyof typeof statusInfo) : undefined;

  const [subs, all, plans] = await Promise.all([
    db.subscription.findMany({
      where: {
        ...base,
        ...(status && { status }),
        ...(f.q && { OR: [{ buyer: { name: { contains: f.q, mode: "insensitive" } } }, { buyer: { email: { contains: f.q, mode: "insensitive" } } }] }),
      },
      include: { buyer: true, product: true, orders: { where: { status: "PAID" }, select: { amountCents: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    db.subscription.findMany({ where: base, select: { status: true, valueCents: true, cycle: true, canceledAt: true } }),
    db.product.count({ where: { producerId: producer.id, recurrence: { not: null } } }),
  ]);

  const active = all.filter((s) => s.status === "ACTIVE");
  const mrr = active.reduce((sum, s) => sum + Math.round(s.valueCents / (months[s.cycle] ?? 1)), 0);
  const monthAgo = new Date(Date.now() - 30 * 86400000);
  const churned = all.filter((s) => s.canceledAt && s.canceledAt >= monthAgo).length;
  const churn = active.length + churned ? ((churned / (active.length + churned)) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      <PageHeader title="Assinaturas" subtitle="Cobranças recorrentes dos seus produtos" />

      {plans === 0 && (
        <Card className="p-5">
          <p className="font-medium text-gray-900">Você ainda não tem produtos de assinatura.</p>
          <p className="mt-1 text-sm text-gray-500">Ao criar ou editar um curso ou e-book, escolha &quot;Assinatura mensal&quot; (ou outro ciclo) no campo Cobrança.</p>
          <Link href="/painel/produtos/novo" className={`${btn} mt-3 inline-block`}>Criar produto de assinatura</Link>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Receita recorrente mensal" value={brl(mrr)} hint="MRR bruto" />
        <Stat label="Assinantes ativos" value={String(active.length)} />
        <Stat label="Em atraso" value={String(all.filter((s) => s.status === "OVERDUE").length)} tone="down" />
        <Stat label="Cancelamentos (30 dias)" value={String(churned)} hint={`churn de ${churn}%`} />
      </div>

      <Card className="p-4">
        <form className="flex flex-wrap gap-3">
          <input name="q" defaultValue={f.q} placeholder="Buscar assinante" className={`${input} max-w-xs`} />
          <select name="status" defaultValue={f.status ?? ""} className={`${input} max-w-48`}>
            <option value="">Todos os status</option>
            <option value="ACTIVE">Ativas</option>
            <option value="OVERDUE">Em atraso</option>
            <option value="CANCELED">Canceladas</option>
          </select>
          <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Filtrar</button>
        </form>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs tracking-wide text-gray-500 uppercase">
            <tr className="border-b border-gray-200">
              <th className="px-4 py-3">Assinante</th>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Plano</th>
              <th className="px-4 py-3">Próxima cobrança</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total pago</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {subs.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">{s.buyer.name}<span className="block text-xs text-gray-500">{s.buyer.email}</span></td>
                <td className="px-4 py-3 text-gray-700">{s.product.title}</td>
                <td className="px-4 py-3 text-gray-700">{brl(s.valueCents)} · {cycleLabel[s.cycle]}<span className="block text-xs text-gray-500">{methodLabel[s.paymentMethod]}</span></td>
                <td className="px-4 py-3 text-gray-700">{s.status === "CANCELED" ? "—" : s.nextDueDate?.toLocaleDateString("pt-BR") ?? "—"}</td>
                <td className="px-4 py-3"><Badge tone={statusInfo[s.status].tone}>{statusInfo[s.status].label}</Badge></td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">
                  {brl(s.orders.reduce((x, o) => x + o.amountCents, 0))}
                  <span className="block text-xs text-gray-500">{s.orders.length} cobranças</span>
                </td>
                <td className="px-4 py-3 text-right">
                  {s.status !== "CANCELED" && (
                    <form action={producerCancelSubscription.bind(null, s.id)}>
                      <button className="text-red-400 hover:underline">Cancelar</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {subs.length === 0 && <Empty>Nenhuma assinatura encontrada.</Empty>}
      </Card>
    </div>
  );
}
