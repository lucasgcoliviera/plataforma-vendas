import { BarChart, HBars } from "@/components/painel/charts";
import { Card, PageHeader, PeriodFilter, Stat, input } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { dayKey, daysBetween, methodLabel, parsePeriod, periodStart, requireProducer } from "@/lib/painel";

const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "—");

export default async function Page({ searchParams }: { searchParams: Promise<{ dias?: string; produto?: string }> }) {
  const { producer } = await requireProducer();
  const sp = await searchParams;
  const days = parsePeriod(sp.dias);
  const start = periodStart(days);
  const products = await db.product.findMany({ where: { producerId: producer.id }, select: { id: true, title: true }, orderBy: { title: "asc" } });
  const productFilter = sp.produto && products.some((p) => p.id === sp.produto) ? { productId: sp.produto } : { product: { producerId: producer.id } };

  const [stats, orders] = await Promise.all([
    db.productStat.findMany({ where: { ...productFilter, day: { gte: start } } }),
    db.order.findMany({
      where: { ...productFilter, createdAt: { gte: start } },
      select: { status: true, paymentMethod: true, amountCents: true, producerCents: true, createdAt: true, paidAt: true, utmSource: true, affiliationId: true, product: { select: { title: true } }, shipment: { select: { state: true } } },
    }),
  ]);

  const views = stats.filter((s) => s.kind === "VIEW").reduce((n, s) => n + s.count, 0);
  const checkouts = stats.filter((s) => s.kind === "CHECKOUT").reduce((n, s) => n + s.count, 0);
  const created = orders.length;
  const paid = orders.filter((o) => ["PAID", "REFUNDED", "CHARGEBACK"].includes(o.status));
  const revenue = paid.filter((o) => o.status === "PAID").reduce((s, o) => s + o.amountCents, 0);

  const funnel = [
    { label: "Visitas na página de vendas", value: views },
    { label: "Abriram o checkout", value: checkouts },
    { label: "Geraram pedido", value: created },
    { label: "Pagaram", value: paid.length },
  ];
  const top = Math.max(funnel[0].value, 1);

  // visitas por dia
  const viewsByDay = new Map<string, number>();
  for (const s of stats) if (s.kind === "VIEW") viewsByDay.set(dayKey(s.day), (viewsByDay.get(dayKey(s.day)) ?? 0) + s.count);
  const salesByDay = new Map<string, number>();
  for (const o of paid) salesByDay.set(dayKey(o.paidAt ?? o.createdAt), (salesByDay.get(dayKey(o.paidAt ?? o.createdAt)) ?? 0) + o.amountCents);
  const range = daysBetween(start, days);
  const label = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

  // origens
  const srcOf = (o: (typeof orders)[number]) => o.utmSource?.toLowerCase() || (o.affiliationId ? "afiliado" : "direto");
  const sources = new Map<string, { views: number; checkouts: number; sales: number; revenue: number }>();
  const bump = (k: string) => sources.get(k) ?? sources.set(k, { views: 0, checkouts: 0, sales: 0, revenue: 0 }).get(k)!;
  for (const s of stats) bump(s.source)[s.kind === "VIEW" ? "views" : "checkouts"] += s.count;
  for (const o of paid) {
    const r = bump(srcOf(o));
    r.sales += 1;
    r.revenue += o.amountCents;
  }
  const sourceRows = [...sources.entries()].sort((a, b) => b[1].revenue - a[1].revenue || b[1].views - a[1].views);

  // aprovação por forma de pagamento
  const methods = (["PIX", "CREDIT_CARD", "BOLETO"] as const).map((m) => {
    const all = orders.filter((o) => o.paymentMethod === m);
    return { m, all: all.length, ok: all.filter((o) => o.paidAt).length };
  });

  // horário das vendas
  const hours = Array.from({ length: 24 }, (_, h) => ({ label: `${h}h`, value: paid.filter((o) => (o.paidAt ?? o.createdAt).getHours() === h).reduce((s, o) => s + o.amountCents, 0) }));

  const states = new Map<string, number>();
  for (const o of paid) if (o.shipment?.state) states.set(o.shipment.state, (states.get(o.shipment.state) ?? 0) + o.amountCents);

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics Pro" subtitle="Funil, origens de tráfego e conversão dos seus produtos">
        <form className="flex gap-2">
          <input type="hidden" name="dias" value={days} />
          <select name="produto" defaultValue={sp.produto ?? ""} className={`${input} w-56`}>
            <option value="">Todos os produtos</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <button className="rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white">Aplicar</button>
        </form>
        <PeriodFilter value={days} base="/painel/analytics" extra={{ produto: sp.produto }} />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Visitas" value={views.toLocaleString("pt-BR")} />
        <Stat label="Conversão da página" value={pct(paid.length, views)} hint="visitas → vendas" />
        <Stat label="Conversão do checkout" value={pct(paid.length, checkouts)} hint="checkout → vendas" />
        <Stat label="Receita por visita" value={views ? brl(Math.round(revenue / views)) : "—"} hint={`${brl(revenue)} no período`} />
      </div>

      <Card className="p-5">
        <h2 className="mb-5 font-semibold text-gray-900">Funil de vendas</h2>
        <div className="space-y-3">
          {funnel.map((f, i) => (
            <div key={f.label} className="flex items-center gap-4">
              <div className="w-48 shrink-0 text-sm text-gray-600">{f.label}</div>
              <div className="h-9 flex-1 rounded-lg bg-gray-100">
                <div
                  className="flex h-9 items-center rounded-lg bg-gradient-to-r from-blue-700 to-blue-500 px-3 text-sm font-semibold text-white"
                  style={{ width: `${Math.max((f.value / top) * 100, f.value ? 6 : 0)}%` }}
                >
                  {f.value.toLocaleString("pt-BR")}
                </div>
              </div>
              <div className="w-16 shrink-0 text-right text-xs text-gray-500">{i === 0 ? "100%" : pct(f.value, funnel[i - 1].value)}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Receita por dia</h2>
          <BarChart data={range.map((d) => ({ label: label(d), value: salesByDay.get(dayKey(d)) ?? 0 }))} height={180} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Visitas por dia</h2>
          <div className="flex h-[180px] items-end gap-[2px]">
            {range.map((d) => {
              const v = viewsByDay.get(dayKey(d)) ?? 0;
              const max = Math.max(...viewsByDay.values(), 1);
              return <div key={dayKey(d)} title={`${label(d)}: ${v} visitas`} className="flex-1 rounded-t bg-blue-400/70" style={{ height: `${(v / max) * 100}%` }} />;
            })}
          </div>
        </Card>
      </div>

      <Card className="overflow-x-auto">
        <h2 className="border-b border-gray-200 px-5 py-4 font-semibold text-gray-900">Origens de tráfego (utm_source)</h2>
        <table className="w-full text-left text-sm">
          <thead className="text-xs tracking-wide text-gray-500 uppercase">
            <tr className="border-b border-gray-200">
              <th className="px-5 py-3">Origem</th>
              <th className="px-5 py-3 text-right">Visitas</th>
              <th className="px-5 py-3 text-right">Checkouts</th>
              <th className="px-5 py-3 text-right">Vendas</th>
              <th className="px-5 py-3 text-right">Conversão</th>
              <th className="px-5 py-3 text-right">Receita</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {sourceRows.map(([k, r]) => (
              <tr key={k}>
                <td className="px-5 py-3 font-medium text-gray-900">{k}</td>
                <td className="px-5 py-3 text-right text-gray-700">{r.views}</td>
                <td className="px-5 py-3 text-right text-gray-700">{r.checkouts}</td>
                <td className="px-5 py-3 text-right text-gray-700">{r.sales}</td>
                <td className="px-5 py-3 text-right text-gray-700">{pct(r.sales, r.views)}</td>
                <td className="px-5 py-3 text-right font-semibold text-gray-900">{brl(r.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {sourceRows.length === 0 && <p className="px-5 py-8 text-center text-sm text-gray-500">Sem dados. Use links com ?utm_source=instagram para separar as origens.</p>}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Aprovação por pagamento</h2>
          <div className="space-y-3 text-sm">
            {methods.map(({ m, all, ok }) => (
              <div key={m} className="flex items-center justify-between">
                <span className="text-gray-700">{methodLabel[m]}</span>
                <span className="text-gray-500">{ok}/{all} · <b className="text-gray-900">{pct(ok, all)}</b></span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold text-gray-900">Horário das vendas</h2>
          <BarChart data={hours} height={140} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Receita por produto</h2>
          <HBars rows={Object.entries(paid.reduce<Record<string, number>>((m, o) => ({ ...m, [o.product.title]: (m[o.product.title] ?? 0) + o.amountCents }), {})).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Vendas físicas por estado</h2>
          <HBars rows={[...states.entries()].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))} />
        </Card>
      </div>
    </div>
  );
}
