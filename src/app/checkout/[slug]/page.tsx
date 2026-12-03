import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { CheckoutForm } from "./checkout-form";
import { sourceOf, trackStat } from "@/lib/analytics";
import { Pixels } from "@/components/pixels";
import { cycleLabel } from "@/lib/painel";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const [{ slug }, { ref }] = await Promise.all([params, searchParams]);
  const product = await db.product.findFirst({ where: { slug, status: "PUBLISHED" }, include: { producer: true } });
  if (!product) notFound();
  const user = await currentUser();
  const jar = await cookies();
  const refCode = ref ?? jar.get(`ref_${slug}`)?.value;
  await trackStat(product.id, "CHECKOUT", sourceOf(jar.get("utm_source")?.value, refCode));

  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_320px]">
      <Pixels ids={product.producer} event={{ name: "InitiateCheckout", value: product.priceCents / 100 }} />
      <div className="rounded-xl border bg-card p-6">
        <h1 className="mb-6 text-2xl font-bold">Finalizar compra</h1>
        <CheckoutForm
          slug={product.slug}
          refCode={refCode}
          physical={product.type === "PHYSICAL"}
          priceCents={product.priceCents}
          maxInstallments={product.recurrence ? 1 : product.maxInstallments}
          recurrenceLabel={product.recurrence ? cycleLabel[product.recurrence] : undefined}
          defaults={{ name: user?.name, email: user?.email, cpfCnpj: user?.cpfCnpj ?? "", phone: user?.phone ?? "" }}
        />
      </div>
      <aside className="h-fit rounded-xl border bg-card p-6">
        {product.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.coverUrl} alt="" className="mb-4 aspect-video w-full rounded-lg object-cover" />
        )}
        <p className="font-semibold">{product.title}</p>
        <p className="text-sm text-gray-500">por {product.producer.displayName}</p>
        <p className="mt-3 text-xl font-bold">
          {brl(product.priceCents)}
          {product.recurrence && <span className="text-sm font-medium text-gray-500"> / {cycleLabel[product.recurrence]?.toLowerCase()}</span>}
        </p>
      </aside>
    </div>
  );
}
