import Link from "next/link";
import { becomeAffiliate } from "@/app/actions/affiliates";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { productTypeLabel } from "@/lib/labels";
import { cycleLabel } from "@/lib/painel";
import { platformFeeBp } from "@/lib/pricing";

export async function VitrineGrid({ q, tipo }: { q?: string; tipo?: string }) {
  const user = await currentUser();
  const type = tipo && ["COURSE", "EBOOK", "PHYSICAL"].includes(tipo) ? (tipo as "COURSE") : undefined;
  const products = await db.product.findMany({
    where: {
      status: "PUBLISHED",
      affiliateEnabled: true,
      affiliateCommissionBp: { gt: 0 },
      producer: { status: "APPROVED" },
      ...(type && { type }),
      ...(q && { title: { contains: q, mode: "insensitive" } }),
    },
    include: { producer: true, _count: { select: { orders: { where: { status: "PAID" } }, affiliations: true } } },
    orderBy: { affiliateCommissionBp: "desc" },
  });
  const mine = new Set(
    user ? (await db.affiliation.findMany({ where: { userId: user.id }, select: { productId: true } })).map((a) => a.productId) : [],
  );
  const fee = platformFeeBp();
  const field = "rounded-xl border border-gray-300 px-3 py-2 text-sm";

  return (
    <div className="space-y-6">
      <form className="flex flex-wrap gap-3">
        <input name="q" defaultValue={q} placeholder="Buscar produto" className={`${field} min-w-60 flex-1`} />
        <select name="tipo" defaultValue={tipo ?? ""} className={field}>
          <option value="">Todos os tipos</option>
          <option value="COURSE">Cursos</option>
          <option value="EBOOK">E-books</option>
          <option value="PHYSICAL">Físicos</option>
        </select>
        <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Buscar</button>
      </form>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((p) => {
          const earn = Math.round(((p.priceCents * (10000 - fee)) / 10000) * (p.affiliateCommissionBp / 10000));
          const own = p.producer.userId === user?.id;
          return (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-card">
              {p.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.coverUrl} alt="" className="aspect-video w-full object-cover" />
              ) : (
                <div className="aspect-video w-full bg-gradient-to-br from-blue-900 to-black" />
              )}
              <div className="flex flex-1 flex-col p-4">
                <span className="text-xs font-semibold text-blue-400">
                  {productTypeLabel[p.type]}
                  {p.recurrence && ` · assinatura ${cycleLabel[p.recurrence]?.toLowerCase()}`}
                </span>
                <Link href={`/p/${p.slug}`} className="mt-1 font-semibold text-gray-900 hover:underline">{p.title}</Link>
                <p className="text-sm text-gray-500">{p.producer.displayName} · {brl(p.priceCents)}</p>
                <div className="my-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-gray-50 p-2">
                    <p className="text-lg font-bold text-blue-400">{p.affiliateCommissionBp / 100}%</p>
                    <p className="text-[11px] text-gray-500">comissão</p>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-2">
                    <p className="text-lg font-bold text-gray-900">{brl(earn)}</p>
                    <p className="text-[11px] text-gray-500">por venda</p>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-2">
                    <p className="text-lg font-bold text-gray-900">{p._count.orders}</p>
                    <p className="text-[11px] text-gray-500">vendas</p>
                  </div>
                </div>
                <div className="mt-auto">
                  {own ? (
                    <p className="text-center text-sm text-gray-500">Produto seu</p>
                  ) : mine.has(p.id) ? (
                    <Link href="/painel/afiliados/minhas" className="block rounded-xl border border-gray-200 py-2 text-center text-sm font-medium text-gray-700">
                      Você já é afiliado · ver link
                    </Link>
                  ) : (
                    <form action={becomeAffiliate.bind(null, p.id)}>
                      <button className="w-full rounded-xl bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-500">Quero me afiliar</button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {products.length === 0 && <p className="text-gray-500">Nenhum produto encontrado.</p>}
      </div>
    </div>
  );
}
