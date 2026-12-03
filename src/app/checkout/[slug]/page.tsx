import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { CheckoutForm } from "./checkout-form";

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
  const refCode = ref ?? (await cookies()).get(`ref_${slug}`)?.value;

  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_320px]">
      <div className="rounded-xl border bg-white p-6">
        <h1 className="mb-6 text-2xl font-bold">Finalizar compra</h1>
        <CheckoutForm
          slug={product.slug}
          refCode={refCode}
          physical={product.type === "PHYSICAL"}
          priceCents={product.priceCents}
          maxInstallments={product.maxInstallments}
          defaults={{ name: user?.name, email: user?.email, cpfCnpj: user?.cpfCnpj ?? "", phone: user?.phone ?? "" }}
        />
      </div>
      <aside className="h-fit rounded-xl border bg-white p-6">
        {product.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.coverUrl} alt="" className="mb-4 aspect-video w-full rounded-lg object-cover" />
        )}
        <p className="font-semibold">{product.title}</p>
        <p className="text-sm text-gray-500">por {product.producer.displayName}</p>
        <p className="mt-3 text-xl font-bold">{brl(product.priceCents)}</p>
      </aside>
    </div>
  );
}
