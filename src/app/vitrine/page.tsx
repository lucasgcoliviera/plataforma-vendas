import Link from "next/link";
import { becomeAffiliate } from "@/app/actions/affiliates";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { productTypeLabel } from "@/lib/labels";
import { platformFeeBp } from "@/lib/pricing";

export const metadata = { title: "Vitrine de afiliados" };

export default async function Page() {
  const user = await currentUser();
  const products = await db.product.findMany({
    where: { status: "PUBLISHED", affiliateEnabled: true, affiliateCommissionBp: { gt: 0 }, producer: { status: "APPROVED" } },
    include: { producer: true },
    orderBy: { affiliateCommissionBp: "desc" },
  });
  const mine = new Set(
    user ? (await db.affiliation.findMany({ where: { userId: user.id }, select: { productId: true } })).map((a) => a.productId) : [],
  );
  const fee = platformFeeBp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Vitrine de afiliados</h1>
        <p className="text-gray-600">Escolha produtos para divulgar e ganhe comissão em cada venda feita pelo seu link.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          // comissão estimada por venda (sobre o valor após a taxa da plataforma)
          const earn = Math.round(((p.priceCents * (10000 - fee)) / 10000) * (p.affiliateCommissionBp / 10000));
          const own = p.producer.userId === user?.id;
          return (
            <div key={p.id} className="flex flex-col rounded-xl border bg-white p-4">
              <span className="text-xs font-semibold text-emerald-700">{productTypeLabel[p.type]}</span>
              <Link href={`/p/${p.slug}`} className="mt-1 font-semibold hover:underline">{p.title}</Link>
              <p className="text-sm text-gray-500">{p.producer.displayName} · {brl(p.priceCents)}</p>
              <p className="my-3 text-sm">
                Comissão de <b>{p.affiliateCommissionBp / 100}%</b> · cerca de <b>{brl(earn)}</b> por venda
              </p>
              <div className="mt-auto">
                {own ? (
                  <p className="text-sm text-gray-500">Produto seu</p>
                ) : mine.has(p.id) ? (
                  <Link href="/painel/afiliados" className="block rounded-lg border py-2 text-center text-sm font-medium">
                    Você já é afiliado · ver link
                  </Link>
                ) : (
                  <form action={becomeAffiliate.bind(null, p.id)}>
                    <button className="w-full rounded-lg bg-emerald-600 py-2 font-semibold text-white">Quero me afiliar</button>
                  </form>
                )}
              </div>
            </div>
          );
        })}
        {products.length === 0 && <p className="text-gray-500">Nenhum produto aberto para afiliados ainda.</p>}
      </div>
    </div>
  );
}
