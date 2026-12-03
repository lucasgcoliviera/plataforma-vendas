import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat, btnGhost, input } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { methodLabel, orderStatusLabel, requireProducer } from "@/lib/painel";
import { salesWhere, type SalesFilters } from "@/lib/sales-query";

const PER_PAGE = 25;
const tone = { PAID: "blue", PENDING: "amber", REFUNDED: "red", CHARGEBACK: "red", CANCELED: "gray" } as const;

export default async function Page({ searchParams }: { searchParams: Promise<SalesFilters & { pagina?: string }> }) {
  const { producer } = await requireProducer();
  const f = await searchParams;
  const page = Math.max(1, Number(f.pagina) || 1);
  const where = salesWhere(producer.id, f);

  const [orders, total, sums, products] = await Promise.all([
    db.order.findMany({
      where,
      include: { product: true, buyer: true, affiliation: { include: { user: true } }, subscription: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.order.count({ where }),
    db.order.aggregate({ where: { ...where, status: "PAID" }, _sum: { producerCents: true, amountCents: true }, _count: true }),
    db.product.findMany({ where: { producerId: producer.id }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const qs = (extra: Record<string, string>) =>
    new URLSearchParams({ ...(Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as Record<string, string>), ...extra }).toString();

  return (
    <div className="space-y-6">
      <PageHeader title="Minhas vendas" subtitle="Todas as vendas dos seus produtos">
        <a href={`/painel/vendas/exportar?${qs({})}`} className={btnGhost}>Exportar CSV</a>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Vendas aprovadas (filtro)" value={String(sums._count)} />
        <Stat label="Valor bruto" value={brl(sums._sum.amountCents ?? 0)} />
        <Stat label="Você recebe" value={brl(sums._sum.producerCents ?? 0)} />
      </div>

      <Card className="p-4">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
          <input name="q" defaultValue={f.q} placeholder="Buscar comprador, e-mail, produto ou ID" className={input} />
          <select name="status" defaultValue={f.status ?? ""} className={input}>
            <option value="">Todos os status</option>
            {Object.entries(orderStatusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select name="metodo" defaultValue={f.metodo ?? ""} className={input}>
            <option value="">Todas as formas</option>
            {Object.entries(methodLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select name="produto" defaultValue={f.produto ?? ""} className={input}>
            <option value="">Todos os produtos</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <select name="dias" defaultValue={f.dias ?? ""} className={input}>
            <option value="">Todo o período</option>
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
            <option value="365">Últimos 12 meses</option>
          </select>
          <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Filtrar</button>
        </form>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs tracking-wide text-gray-500 uppercase">
            <tr className="border-b border-gray-200">
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Comprador</th>
              <th className="px-4 py-3">Pagamento</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Você recebe</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-gray-100/50">
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{o.createdAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="px-4 py-3">
                  <Link href={`/painel/vendas/${o.id}`} className="font-medium text-gray-900 hover:text-blue-400">{o.product.title}</Link>
                  <span className="block text-xs text-gray-500">
                    {o.subscription ? "Assinatura" : "Venda única"}
                    {o.affiliation && ` · via ${o.affiliation.user.name}`}
                  </span>
                </td>
                <td className="px-4 py-3">{o.buyer.name}<span className="block text-xs text-gray-500">{o.buyer.email}</span></td>
                <td className="px-4 py-3">{methodLabel[o.paymentMethod]}{o.installments > 1 ? ` ${o.installments}x` : ""}</td>
                <td className="px-4 py-3">
                  <Badge tone={tone[o.status]}>{orderStatusLabel[o.status]}</Badge>
                  {o.refundRequestedAt && o.status === "PAID" && <span className="mt-1 block text-xs text-red-400">Pediu reembolso</span>}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">{brl(o.producerCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <Empty>Nenhuma venda encontrada com esses filtros.</Empty>}
      </Card>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          {page > 1 && <Link href={`?${qs({ pagina: String(page - 1) })}`} className={btnGhost}>Anterior</Link>}
          <span className="text-gray-500">Página {page} de {pages}</span>
          {page < pages && <Link href={`?${qs({ pagina: String(page + 1) })}`} className={btnGhost}>Próxima</Link>}
        </div>
      )}
    </div>
  );
}
