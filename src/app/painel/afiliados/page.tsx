import Link from "next/link";
import { setAffiliateApproved } from "@/app/actions/affiliate-admin";
import { HBars } from "@/components/painel/charts";
import { Badge, Card, Empty, PageHeader, Stat, btnGhost } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { requireProducer } from "@/lib/painel";

export default async function Page() {
  const { producer } = await requireProducer();
  const [affiliations, products] = await Promise.all([
    db.affiliation.findMany({
      where: { product: { producerId: producer.id } },
      include: { user: true, product: true, orders: { where: { status: "PAID" }, select: { amountCents: true, affiliateCents: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.product.findMany({
      where: { producerId: producer.id, status: { not: "ARCHIVED" } },
      select: { id: true, title: true, affiliateEnabled: true, affiliateCommissionBp: true },
    }),
  ]);
  const rows = affiliations.map((a) => ({
    a,
    sales: a.orders.length,
    revenue: a.orders.reduce((s, o) => s + o.amountCents, 0),
    commission: a.orders.reduce((s, o) => s + o.affiliateCents, 0),
  }));
  const byAffiliate = new Map<string, number>();
  for (const r of rows) byAffiliate.set(r.a.user.name, (byAffiliate.get(r.a.user.name) ?? 0) + r.revenue);

  return (
    <div className="space-y-6">
      <PageHeader title="Meus afiliados" subtitle="Pessoas que divulgam seus produtos">
        <Link href="/painel/produtos" className={btnGhost}>Configurar comissões</Link>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Afiliados" value={String(new Set(affiliations.map((a) => a.userId)).size)} />
        <Stat label="Vendas por afiliados" value={String(rows.reduce((s, r) => s + r.sales, 0))} />
        <Stat label="Faturamento gerado" value={brl(rows.reduce((s, r) => s + r.revenue, 0))} />
        <Stat label="Comissões pagas" value={brl(rows.reduce((s, r) => s + r.commission, 0))} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs tracking-wide text-gray-500 uppercase">
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3">Afiliado</th>
                <th className="px-4 py-3">Produto</th>
                <th className="px-4 py-3 text-right">Vendas</th>
                <th className="px-4 py-3 text-right">Comissão</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rows.map(({ a, sales, commission }) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">{a.user.name}<span className="block text-xs text-gray-500">{a.user.email} · desde {a.createdAt.toLocaleDateString("pt-BR")}</span></td>
                  <td className="px-4 py-3 text-gray-700">{a.product.title}</td>
                  <td className="px-4 py-3 text-right text-gray-900">{sales}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{brl(commission)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {a.approved ? (
                      <form action={setAffiliateApproved.bind(null, a.id, false)}>
                        <button className="text-red-400 hover:underline">Bloquear</button>
                      </form>
                    ) : (
                      <form action={setAffiliateApproved.bind(null, a.id, true)} className="flex items-center justify-end gap-2">
                        <Badge tone="red">Bloqueado</Badge>
                        <button className="text-blue-400 hover:underline">Liberar</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>Nenhum afiliado ainda. Ative a afiliação nos seus produtos para aparecer na vitrine.</Empty>}
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-4 font-semibold text-gray-900">Melhores afiliados</h2>
            <HBars rows={[...byAffiliate.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }))} />
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 font-semibold text-gray-900">Seus produtos</h2>
            <ul className="space-y-2 text-sm">
              {products.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <Link href={`/painel/produtos/${p.id}`} className="truncate text-gray-700 hover:text-blue-400">{p.title}</Link>
                  {p.affiliateEnabled ? <Badge tone="blue">{p.affiliateCommissionBp / 100}%</Badge> : <Badge>Fechado</Badge>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
