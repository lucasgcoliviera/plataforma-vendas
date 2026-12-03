import Link from "next/link";
import { BarChart, HBars } from "@/components/painel/charts";
import { Badge, Card, PageHeader, PeriodFilter, Stat, btn } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { dayKey, daysBetween, methodLabel, orderStatusLabel, parsePeriod, periodStart, requireProducer } from "@/lib/painel";

const accountStatus = {
  PENDING: { text: "Conta de recebimento pendente", tone: "amber" as const },
  APPROVED: { text: "Conta de recebimento ativa", tone: "blue" as const },
  REJECTED: { text: "Cadastro recusado", tone: "red" as const },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const { producer } = await requireProducer();
  const days = parsePeriod((await searchParams).dias);
  const start = periodStart(days);
  const prevStart = periodStart(days * 2);

  const mine = { product: { producerId: producer.id } };
  const [paid, prevPaid, refunds, activeSubs, pendingCount, recent, productCount] = await Promise.all([
    db.order.findMany({
      where: { ...mine, status: "PAID", paidAt: { gte: start } },
      select: { paidAt: true, producerCents: true, amountCents: true, paymentMethod: true, product: { select: { title: true } }, affiliationId: true },
    }),
    db.order.aggregate({ where: { ...mine, status: "PAID", paidAt: { gte: prevStart, lt: start } }, _sum: { producerCents: true }, _count: true }),
    db.order.count({ where: { ...mine, status: { in: ["REFUNDED", "CHARGEBACK"] }, updatedAt: { gte: start } } }),
    db.subscription.count({ where: { product: { producerId: producer.id }, status: "ACTIVE" } }),
    db.order.count({ where: { ...mine, status: "PENDING" } }),
    db.order.findMany({ where: mine, include: { product: true, buyer: true }, orderBy: { createdAt: "desc" }, take: 8 }),
    db.product.count({ where: { producerId: producer.id, status: "PUBLISHED" } }),
  ]);

  const revenue = paid.reduce((s, o) => s + o.producerCents, 0);
  const prevRevenue = prevPaid._sum.producerCents ?? 0;
  const growth = prevRevenue ? Math.round(((revenue - prevRevenue) / prevRevenue) * 100) : null;
  const ticket = paid.length ? Math.round(paid.reduce((s, o) => s + o.amountCents, 0) / paid.length) : 0;
  const viaAffiliates = paid.filter((o) => o.affiliationId).length;

  const byDay = new Map<string, number>();
  for (const o of paid) byDay.set(dayKey(o.paidAt!), (byDay.get(dayKey(o.paidAt!)) ?? 0) + o.producerCents);
  const chart = daysBetween(start, days).map((d) => ({
    label: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
    value: byDay.get(dayKey(d)) ?? 0,
  }));

  const group = (key: (o: (typeof paid)[number]) => string) => {
    const m = new Map<string, { value: number; n: number }>();
    for (const o of paid) {
      const k = key(o);
      const cur = m.get(k) ?? { value: 0, n: 0 };
      m.set(k, { value: cur.value + o.producerCents, n: cur.n + 1 });
    }
    return [...m.entries()].sort((a, b) => b[1].value - a[1].value).map(([label, v]) => ({ label, value: v.value, sub: `· ${v.n}` }));
  };
  const st = accountStatus[producer.status];

  return (
    <div className="space-y-6">
      <PageHeader title={`Olá, ${producer.displayName}`} subtitle="Resumo do seu negócio">
        <Badge tone={st.tone}>{st.text}</Badge>
        <PeriodFilter value={days} base="/painel" />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Faturamento líquido"
          value={brl(revenue)}
          hint={growth === null ? "sem período anterior" : `${growth >= 0 ? "+" : ""}${growth}% vs. período anterior`}
          tone={growth !== null && growth < 0 ? "down" : "up"}
        />
        <Stat label="Vendas aprovadas" value={String(paid.length)} hint={`${pendingCount} aguardando pagamento`} />
        <Stat label="Ticket médio" value={brl(ticket)} hint={`${viaAffiliates} vendas via afiliados`} />
        <Stat label="Assinantes ativos" value={String(activeSubs)} hint={`${refunds} reembolsos no período`} tone={refunds ? "down" : undefined} />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Faturamento por dia</h2>
          <span className="text-xs text-gray-500">valor líquido que você recebe</span>
        </div>
        <BarChart data={chart} />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Produtos que mais vendem</h2>
          <HBars rows={group((o) => o.product.title).slice(0, 6)} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Formas de pagamento</h2>
          <HBars rows={group((o) => methodLabel[o.paymentMethod])} />
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Últimas vendas</h2>
          <Link href="/painel/vendas" className="text-sm text-blue-400 hover:underline">Ver todas</Link>
        </div>
        <div className="divide-y divide-gray-200">
          {recent.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <div>
                <p className="font-medium text-gray-900">{o.product.title}</p>
                <p className="text-gray-500">{o.buyer.name} · {o.createdAt.toLocaleString("pt-BR")}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={o.status === "PAID" ? "blue" : o.status === "PENDING" ? "amber" : "gray"}>{orderStatusLabel[o.status]}</Badge>
                <span className="w-24 text-right font-semibold text-gray-900">{brl(o.producerCents)}</span>
              </div>
            </div>
          ))}
          {recent.length === 0 && (
            <div className="px-5 py-10 text-center">
              <p className="mb-4 text-gray-500">Nenhuma venda ainda.</p>
              <Link href="/painel/produtos/novo" className={btn}>Criar meu primeiro produto</Link>
            </div>
          )}
        </div>
      </Card>
      <p className="text-xs text-gray-500">{productCount} produtos publicados.</p>
    </div>
  );
}
