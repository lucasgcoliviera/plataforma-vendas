import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";

export default async function Page() {
  const user = await requireUser(["PRODUCER", "ADMIN"]);
  const affiliations = await db.affiliation.findMany({
    where: { userId: user.id },
    include: { product: true, orders: { where: { status: "PAID" }, select: { affiliateCents: true } } },
    orderBy: { createdAt: "desc" },
  });
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Minhas afiliações</h1>
        <Link href="/vitrine" className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white">Encontrar produtos</Link>
      </div>
      <div className="divide-y rounded-xl border bg-white">
        {affiliations.map((a) => {
          const total = a.orders.reduce((s, o) => s + o.affiliateCents, 0);
          const link = `${appUrl}/p/${a.product.slug}?ref=${a.code}`;
          return (
            <div key={a.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{a.product.title}</p>
                <p className="text-sm text-gray-600">
                  {a.orders.length} vendas · <b>{brl(total)}</b> em comissões
                </p>
              </div>
              <input readOnly value={link} className="w-full rounded-lg border bg-gray-50 px-3 py-2 font-mono text-xs" />
              {!a.product.affiliateEnabled && <p className="text-sm text-amber-700">O produtor desativou afiliados neste produto.</p>}
            </div>
          );
        })}
        {affiliations.length === 0 && <p className="px-4 py-6 text-center text-gray-500">Você ainda não é afiliado de nenhum produto.</p>}
      </div>
    </div>
  );
}
