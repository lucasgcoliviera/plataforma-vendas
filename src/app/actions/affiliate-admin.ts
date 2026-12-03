"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireProducer } from "@/lib/painel";

export async function setAffiliateApproved(affiliationId: string, approved: boolean) {
  const { producer } = await requireProducer();
  await db.affiliation.updateMany({ where: { id: affiliationId, product: { producerId: producer.id } }, data: { approved } });
  revalidatePath("/painel/afiliados");
}
