import Link from "next/link";
import { notFound } from "next/navigation";
import { setProductStatus, updateProduct } from "@/app/actions/products";
import { ProductForm } from "@/components/product-form";
import { CourseEditor, EbookEditor } from "@/components/content-editor";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { productStatusLabel } from "@/lib/labels";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(["PRODUCER"]);
  const product = await db.product.findFirst({
    where: { id, producerId: user.producer!.id },
    include: {
      modules: { orderBy: { position: "asc" }, include: { lessons: { orderBy: { position: "asc" } } } },
      ebookFiles: true,
    },
  });
  if (!product) notFound();
  const canPublish = user.producer!.status === "APPROVED";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
        <div>
          <p className="text-sm text-gray-500">Status: {productStatusLabel[product.status]}</p>
          {product.status === "PUBLISHED" && (
            <Link href={`/p/${product.slug}`} className="text-sm text-emerald-700" target="_blank">
              Ver página de vendas →
            </Link>
          )}
          {!canPublish && <p className="text-sm text-amber-700">Publicação liberada quando sua conta de recebimento estiver ativa.</p>}
        </div>
        <div className="flex gap-2">
          {product.status !== "PUBLISHED" ? (
            <form action={setProductStatus.bind(null, product.id, "PUBLISHED")}>
              <button disabled={!canPublish} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
                Publicar
              </button>
            </form>
          ) : (
            <form action={setProductStatus.bind(null, product.id, "DRAFT")}>
              <button className="rounded-lg border px-4 py-2">Despublicar</button>
            </form>
          )}
          <form action={setProductStatus.bind(null, product.id, "ARCHIVED")}>
            <button className="rounded-lg border px-4 py-2 text-red-600">Arquivar</button>
          </form>
        </div>
      </div>
      <div className="rounded-xl border bg-white p-6">
        <h1 className="mb-6 text-2xl font-bold">Editar produto</h1>
        <ProductForm action={updateProduct.bind(null, product.id)} product={product} />
      </div>
      {product.type === "COURSE" && (
        <div className="rounded-xl border bg-white p-6">
          <CourseEditor productId={product.id} modules={product.modules} />
        </div>
      )}
      {product.type === "EBOOK" && (
        <div className="rounded-xl border bg-white p-6">
          <EbookEditor productId={product.id} files={product.ebookFiles} />
        </div>
      )}
    </div>
  );
}
