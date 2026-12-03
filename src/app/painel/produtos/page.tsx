import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { productStatusLabel, productTypeLabel } from "@/lib/labels";

export default async function Page() {
  const user = await requireUser(["PRODUCER"]);
  const products = await db.product.findMany({
    where: { producerId: user.producer!.id, status: { not: "ARCHIVED" } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Meus produtos</h1>
        <Link href="/painel/produtos/novo" className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white">
          Novo produto
        </Link>
      </div>
      <div className="divide-y rounded-xl border bg-white">
        {products.map((p) => (
          <Link key={p.id} href={`/painel/produtos/${p.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
            <div>
              <p className="font-medium">{p.title}</p>
              <p className="text-sm text-gray-500">{productTypeLabel[p.type]} · {productStatusLabel[p.status]}</p>
            </div>
            <span className="font-semibold">{brl(p.priceCents)}</span>
          </Link>
        ))}
        {products.length === 0 && <p className="px-4 py-6 text-center text-gray-500">Você ainda não tem produtos.</p>}
      </div>
    </div>
  );
}
