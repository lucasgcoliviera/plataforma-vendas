import { createProduct } from "@/app/actions/products";
import { ProductForm } from "@/components/product-form";
import { requireUser } from "@/lib/auth";

export default async function Page() {
  await requireUser(["PRODUCER"]);
  return (
    <div className="mx-auto max-w-3xl rounded-xl border bg-white p-6">
      <h1 className="mb-6 text-2xl font-bold">Novo produto</h1>
      <ProductForm action={createProduct} />
    </div>
  );
}
