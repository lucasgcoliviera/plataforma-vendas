"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import type { FormState } from "./auth";
import { keep } from "@/lib/form-values";

const reais = z
  .string()
  .transform((v) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100))
  .refine((c) => Number.isFinite(c) && c >= 500, "Preço mínimo de R$ 5,00");

const optInt = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(0).optional());

const productSchema = z
  .object({
    type: z.enum(["COURSE", "EBOOK", "PHYSICAL"]),
    title: z.string().trim().min(3, "Título muito curto").max(120),
    description: z.string().trim().min(20, "Descreva o produto com pelo menos 20 caracteres"),
    coverUrl: z.string().trim().url("URL inválida").optional().or(z.literal("")),
    price: reais,
    maxInstallments: z.coerce.number().int().min(1).max(12),
    recurrence: z.enum(["", "MONTHLY", "QUARTERLY", "SEMIANNUALLY", "YEARLY"]).optional(),
    affiliateEnabled: z.preprocess((v) => v === "on", z.boolean()),
    affiliateCommission: z.coerce.number().min(0).max(80, "Máximo de 80%"),
    stock: optInt,
    weightGrams: optInt,
    heightCm: optInt,
    widthCm: optInt,
    lengthCm: optInt,
  })
  .superRefine((d, ctx) => {
    if (d.affiliateEnabled && d.affiliateCommission <= 0)
      ctx.addIssue({ path: ["affiliateCommission"], code: "custom", message: "Defina a comissão do afiliado" });
    if (d.type !== "PHYSICAL") return;
    for (const f of ["stock", "weightGrams", "heightCm", "widthCm", "lengthCm"] as const)
      if (d[f] === undefined) ctx.addIssue({ path: [f], code: "custom", message: "Obrigatório para produto físico" });
  });

function toData(d: z.infer<typeof productSchema>) {
  const physical = d.type === "PHYSICAL";
  return {
    type: d.type,
    title: d.title,
    description: d.description,
    coverUrl: d.coverUrl || null,
    priceCents: d.price,
    maxInstallments: d.recurrence && !physical ? 1 : d.maxInstallments,
    recurrence: physical ? null : d.recurrence || null,
    affiliateEnabled: d.affiliateEnabled,
    affiliateCommissionBp: d.affiliateEnabled ? Math.round(d.affiliateCommission * 100) : 0,
    stock: physical ? d.stock : null,
    weightGrams: physical ? d.weightGrams : null,
    heightCm: physical ? d.heightCm : null,
    widthCm: physical ? d.widthCm : null,
    lengthCm: physical ? d.lengthCm : null,
  };
}

async function producerOrThrow() {
  const user = await requireUser(["PRODUCER"]);
  if (!user.producer) redirect("/");
  return user.producer;
}

async function ownProduct(id: string) {
  const producer = await producerOrThrow();
  const product = await db.product.findFirst({ where: { id, producerId: producer.id } });
  if (!product) redirect("/painel/produtos");
  return product;
}

async function uniqueSlug(title: string) {
  const base = slugify(title) || "produto";
  const exists = await db.product.findUnique({ where: { slug: base } });
  return exists ? `${base}-${Date.now().toString(36)}` : base;
}

export async function createProduct(_: FormState, formData: FormData): Promise<FormState> {
  const producer = await producerOrThrow();
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values: keep(formData) };

  const product = await db.product.create({
    data: { ...toData(parsed.data), producerId: producer.id, slug: await uniqueSlug(parsed.data.title) },
  });
  redirect(`/painel/produtos/${product.id}`);
}

export async function updateProduct(id: string, _: FormState, formData: FormData): Promise<FormState> {
  await ownProduct(id);
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values: keep(formData) };
  await db.product.update({ where: { id }, data: toData(parsed.data) });
  revalidatePath(`/painel/produtos/${id}`);
  return { error: undefined };
}

export async function setProductStatus(id: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") {
  const product = await ownProduct(id);
  if (status === "PUBLISHED") {
    const producer = await producerOrThrow();
    if (producer.status !== "APPROVED") return; // sem conta de recebimento ativa não publica
  }
  await db.product.update({ where: { id: product.id }, data: { status } });
  revalidatePath("/painel/produtos");
  revalidatePath(`/painel/produtos/${id}`);
  revalidatePath(`/p/${product.slug}`);
}
