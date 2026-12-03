"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function becomeAffiliate(productId: string) {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/painel/vitrine");
  if (!user.producer) redirect("/ativar-conta?next=/painel/vitrine");

  const product = await db.product.findFirst({
    where: { id: productId, status: "PUBLISHED", affiliateEnabled: true },
    include: { producer: true },
  });
  if (!product || product.producer.userId === user.id) return;

  await db.affiliation.upsert({
    where: { userId_productId: { userId: user.id, productId } },
    create: { userId: user.id, productId, code: randomBytes(5).toString("hex") },
    update: {},
  });
  revalidatePath("/vitrine");
  redirect("/painel/afiliados/minhas");
}
