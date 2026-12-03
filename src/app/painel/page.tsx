import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";

const statusLabel = {
  PENDING: { text: "Conta de recebimento pendente", cls: "bg-amber-50 text-amber-800" },
  APPROVED: { text: "Conta de recebimento ativa", cls: "bg-emerald-50 text-emerald-800" },
  REJECTED: { text: "Cadastro recusado", cls: "bg-red-50 text-red-800" },
} as const;

export default async function Page() {
  const user = await requireUser(["PRODUCER", "ADMIN"]);
  const p = user.producer;
  const productCount = p ? await db.product.count({ where: { producerId: p.id, status: { not: "ARCHIVED" } } }) : 0;
  const now = new Date();
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sum = async (since: Date) => {
    if (!p) return { cents: 0, count: 0 };
    const r = await db.order.aggregate({
      where: { status: "PAID", paidAt: { gte: since }, product: { producerId: p.id } },
      _sum: { producerCents: true },
      _count: true,
    });
    return { cents: r._sum.producerCents ?? 0, count: r._count };
  };
  const [today, month, affiliate] = await Promise.all([
    sum(startDay),
    sum(startMonth),
    db.order.aggregate({
      where: { status: "PAID", paidAt: { gte: startMonth }, affiliation: { userId: user.id } },
      _sum: { affiliateCents: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Olá, {p?.displayName ?? user.name}</h1>
      {p && (
        <div className={`rounded-xl px-4 py-3 ${statusLabel[p.status].cls}`}>
          <p className="font-medium">{statusLabel[p.status].text}</p>
          {p.status === "PENDING" && (
            <p className="text-sm">
              Estamos criando sua conta no Asaas. Você já pode montar seus produtos; as vendas são liberadas quando a
              conta estiver ativa.
            </p>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Vendas hoje", `${brl(today.cents)} · ${today.count}`],
          ["Vendas no mês", `${brl(month.cents)} · ${month.count}`],
          ["Comissões de afiliado no mês", brl(affiliate._sum.affiliateCents ?? 0)],
          ["Produtos", String(productCount)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-white p-4">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/painel/produtos" className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white">
          Gerenciar produtos
        </Link>
        <Link href="/painel/vendas" className="rounded-lg border bg-white px-4 py-2 font-semibold">
          Ver vendas
        </Link>
        <Link href="/painel/afiliados" className="rounded-lg border bg-white px-4 py-2 font-semibold">
          Minhas afiliações
        </Link>
        <Link href="/painel/financeiro" className="rounded-lg border bg-white px-4 py-2 font-semibold">
          Financeiro e saques
        </Link>
      </div>
    </div>
  );
}
