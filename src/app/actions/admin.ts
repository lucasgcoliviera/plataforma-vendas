"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { provisionProducerAccount } from "@/lib/producers";

export async function retryProvision(producerId: string) {
  await requireUser(["ADMIN"]);
  await provisionProducerAccount(producerId);
  revalidatePath("/admin");
}

export async function setProducerStatus(producerId: string, status: "APPROVED" | "REJECTED") {
  await requireUser(["ADMIN"]);
  const p = await db.producerProfile.findUniqueOrThrow({ where: { id: producerId } });
  // Só aprova quem tem subconta Asaas; sem ela não há como receber o split.
  if (status === "APPROVED" && !p.asaasWalletId) return;
  await db.producerProfile.update({ where: { id: producerId }, data: { status } });
  revalidatePath("/admin");
}
