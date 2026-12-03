"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireProducer } from "@/lib/painel";
import { cancelSubscriptionById } from "@/lib/subscriptions";

export async function producerCancelSubscription(subscriptionId: string) {
  const { producer } = await requireProducer();
  const sub = await db.subscription.findFirst({ where: { id: subscriptionId, product: { producerId: producer.id } } });
  if (!sub) return;
  await cancelSubscriptionById(sub.id);
  revalidatePath("/painel/assinaturas");
}

export async function buyerCancelSubscription(subscriptionId: string) {
  const user = await requireUser();
  const sub = await db.subscription.findFirst({ where: { id: subscriptionId, buyerId: user.id } });
  if (!sub) return;
  await cancelSubscriptionById(sub.id);
  revalidatePath("/minha-conta");
}
