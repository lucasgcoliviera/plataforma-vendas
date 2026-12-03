import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat, btn } from "@/components/painel/ui";
import { CopyField } from "@/components/painel/copy-field";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { requireProducer } from "@/lib/painel";

export default async function Page() {
  const { user } = await requireProducer();
  const affiliations = await db.affiliation.findMany({
    where: { userId: user.id },
    include: { product: true, orders: { where: { status: "PAID" }, select: { affiliateCents: true, paidAt: true } } },
    orderBy: { createdAt: "desc" },
  });
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const total = affiliations.reduce((s, a) => s + a.orders.reduce((x, o) => x + o.affiliateCents, 0), 0);
  const sales = affiliations.reduce((s, a) => s + a.orders.length, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Minhas afiliações" subtitle="Produtos que você divulga como afiliado">
        <Link href="/painel/vitrine" className={btn}>Encontrar produtos</Link>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Comissões recebidas" value={brl(total)} />
        <Stat label="Vendas pelo seu link" value={String(sales)} />
        <Stat label="Produtos afiliados" value={String(affiliations.length)} />
      </div>
      <div className="space-y-3">
        {affiliations.map((a) => {
          const earned = a.orders.reduce((s, o) => s + o.affiliateCents, 0);
          return (
            <Card key={a.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-gray-900">{a.product.title}</p>
                  <p className="text-sm text-gray-500">Comissão de {a.product.affiliateCommissionBp / 100}% · {a.orders.length} vendas · {brl(earned)}</p>
                </div>
                {!a.approved ? <Badge tone="red">Bloqueado pelo produtor</Badge> : !a.product.affiliateEnabled ? <Badge tone="amber">Afiliação pausada</Badge> : <Badge tone="blue">Ativo</Badge>}
              </div>
              <CopyField value={`${appUrl}/p/${a.product.slug}?ref=${a.code}`} />
              <p className="text-xs text-gray-500">Dica: acrescente &amp;utm_source=instagram (ou outra origem) para ver de onde vêm suas vendas.</p>
            </Card>
          );
        })}
        {affiliations.length === 0 && <Card><Empty>Você ainda não é afiliado de nenhum produto.</Empty></Card>}
      </div>
    </div>
  );
}
