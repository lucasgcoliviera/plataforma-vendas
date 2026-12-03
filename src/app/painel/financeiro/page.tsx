import { fetchBalance } from "@/app/actions/finance";
import { Badge, Card, Empty, PageHeader, PeriodFilter, Stat } from "@/components/painel/ui";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { parsePeriod, periodStart, requireProducer } from "@/lib/painel";
import { WithdrawForm } from "./withdraw-form";

type Entry = { date: Date; label: string; sub: string; cents: number; kind: "venda" | "comissao" | "estorno" | "saque" };

export default async function Page({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const { user, producer } = await requireProducer();
  const days = parsePeriod((await searchParams).dias);
  const start = periodStart(days);

  const [balance, sales, commissions, reversals, withdrawals, pending] = await Promise.all([
    fetchBalance(),
    db.order.findMany({ where: { product: { producerId: producer.id }, status: { in: ["PAID", "REFUNDED", "CHARGEBACK"] }, paidAt: { gte: start } }, include: { product: true, buyer: true } }),
    db.order.findMany({ where: { affiliation: { userId: user.id }, status: { in: ["PAID", "REFUNDED", "CHARGEBACK"] }, paidAt: { gte: start } }, include: { product: true } }),
    db.order.findMany({ where: { OR: [{ product: { producerId: producer.id } }, { affiliation: { userId: user.id } }], status: { in: ["REFUNDED", "CHARGEBACK"] }, updatedAt: { gte: start } }, include: { product: true, affiliation: true } }),
    db.withdrawal.findMany({ where: { userId: user.id, createdAt: { gte: start } }, orderBy: { createdAt: "desc" } }),
    db.order.aggregate({ where: { product: { producerId: producer.id }, status: "PENDING" }, _sum: { producerCents: true } }),
  ]);

  const entries: Entry[] = [
    ...sales.map((o) => ({ date: o.paidAt!, label: `Venda · ${o.product.title}`, sub: o.buyer.name, cents: o.producerCents, kind: "venda" as const })),
    ...commissions.map((o) => ({ date: o.paidAt!, label: `Comissão · ${o.product.title}`, sub: "afiliado", cents: o.affiliateCents, kind: "comissao" as const })),
    ...reversals.map((o) => ({
      date: o.updatedAt,
      label: `${o.status === "REFUNDED" ? "Reembolso" : "Contestação"} · ${o.product.title}`,
      sub: "estorno",
      cents: -(o.affiliation?.userId === user.id ? o.affiliateCents : o.producerCents),
      kind: "estorno" as const,
    })),
    ...withdrawals.filter((w) => w.status !== "FAILED").map((w) => ({ date: w.createdAt, label: "Saque via Pix", sub: w.pixKey, cents: -w.valueCents, kind: "saque" as const })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  const credits = entries.filter((e) => e.cents > 0 && e.kind !== "saque").reduce((s, e) => s + e.cents, 0);
  const debits = entries.filter((e) => e.kind === "estorno").reduce((s, e) => s + e.cents, 0);
  const withdrawn = withdrawals.filter((w) => w.status !== "FAILED").reduce((s, w) => s + w.valueCents, 0);
  const tone = { venda: "blue", comissao: "green", estorno: "red", saque: "gray" } as const;

  return (
    <div className="space-y-6">
      <PageHeader title="Financeiro" subtitle="Saldo, saques e extrato da sua conta de recebimento">
        <PeriodFilter value={days} base="/painel/financeiro" />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Saldo disponível" value={balance === null ? "—" : brl(balance)} hint={balance === null ? "conta Asaas não conectada" : "na sua conta Asaas"} />
        <Stat label="A receber" value={brl(pending._sum.producerCents ?? 0)} hint="pedidos aguardando pagamento" />
        <Stat label="Entradas no período" value={brl(credits)} hint={debits ? `${brl(debits)} em estornos` : undefined} tone={debits ? "down" : "up"} />
        <Stat label="Sacado no período" value={brl(withdrawn)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <h2 className="border-b border-gray-200 px-5 py-4 font-semibold text-gray-900">Extrato</h2>
          <div className="divide-y divide-gray-200">
            {entries.map((e, i) => (
              <div key={i} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-gray-900">{e.label}</p>
                  <p className="text-xs text-gray-500">{e.date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · {e.sub}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Badge tone={tone[e.kind]}>{e.kind === "comissao" ? "comissão" : e.kind}</Badge>
                  <span className={`w-24 text-right font-semibold ${e.cents < 0 ? "text-red-400" : "text-blue-300"}`}>{brl(e.cents)}</span>
                </div>
              </div>
            ))}
            {entries.length === 0 && <Empty>Nenhuma movimentação no período.</Empty>}
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-4 font-semibold text-gray-900">Sacar via Pix</h2>
            <WithdrawForm />
          </Card>
          <Card className="space-y-2 p-5 text-xs text-gray-500">
            <p className="text-sm font-semibold text-gray-900">Prazos de recebimento</p>
            <p>Pix: disponível logo após o pagamento.</p>
            <p>Boleto: 1 dia útil após a compensação.</p>
            <p>Cartão: 30 dias após cada parcela (ou antecipação no Asaas).</p>
            <p>Os valores já vêm com a comissão da plataforma e dos afiliados descontada.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
