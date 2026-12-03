import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { productTypeLabel } from "@/lib/labels";
import { sourceOf, trackStat } from "@/lib/analytics";
import { Pixels } from "@/components/pixels";
import { cycleLabel } from "@/lib/painel";

async function getProduct(slug: string) {
  return db.product.findFirst({ where: { slug, status: "PUBLISHED" }, include: { producer: true } });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  return product ? { title: product.title, description: product.description.slice(0, 160) } : {};
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string; utm_source?: string }>;
}) {
  const [{ slug }, { ref, utm_source }] = await Promise.all([params, searchParams]);
  const product = await getProduct(slug);
  if (!product) notFound();
  await trackStat(product.id, "VIEW", sourceOf(utm_source, ref));
  const soldOut = product.type === "PHYSICAL" && (product.stock ?? 0) <= 0;
  const installment = product.priceCents / product.maxInstallments;
  const checkoutHref = `/checkout/${product.slug}${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`;

  return (
    <article className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <Pixels ids={product.producer} event={{ name: "ViewContent", value: product.priceCents / 100 }} />
      <div className="space-y-6">
        {product.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.coverUrl} alt={product.title} className="aspect-video w-full rounded-xl object-cover" />
        )}
        <div>
          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400">
            {productTypeLabel[product.type]}
          </span>
          <h1 className="mt-3 text-3xl font-bold">{product.title}</h1>
          <p className="mt-1 text-gray-500">por {product.producer.displayName}</p>
        </div>
        <div className="whitespace-pre-line leading-relaxed text-gray-700">{product.description}</div>
      </div>
      <aside className="h-fit rounded-xl border bg-card p-6 lg:sticky lg:top-6">
        <p className="text-3xl font-bold">
          {brl(product.priceCents)}
          {product.recurrence && <span className="text-base font-medium text-gray-500"> / {cycleLabel[product.recurrence]?.toLowerCase()}</span>}
        </p>
        {!product.recurrence && product.maxInstallments > 1 && (
          <p className="text-sm text-gray-500">ou até {product.maxInstallments}x de {brl(Math.ceil(installment))}</p>
        )}
        {soldOut ? (
          <p className="mt-6 rounded-lg bg-gray-100 py-3 text-center font-semibold text-gray-500">Esgotado</p>
        ) : (
          <Link href={checkoutHref} className="mt-6 block rounded-lg bg-blue-600 py-3 text-center font-semibold text-white hover:bg-blue-500">
            {product.recurrence ? "Assinar agora" : "Comprar agora"}
          </Link>
        )}
        <p className="mt-4 text-center text-xs text-gray-500">Pix, cartão de crédito ou boleto · Compra segura</p>
      </aside>
    </article>
  );
}
