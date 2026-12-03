"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

async function ownShipment(orderId: string) {
  const user = await requireUser(["PRODUCER"]);
  return db.shipment.findFirst({
    where: { orderId, order: { status: "PAID", product: { producerId: user.producer!.id } } },
  });
}

export async function markShipped(orderId: string, formData: FormData) {
  const shipment = await ownShipment(orderId);
  if (!shipment) return;
  const trackingCode = z.string().trim().min(5).max(40).parse(formData.get("trackingCode"));
  await db.shipment.update({ where: { id: shipment.id }, data: { trackingCode, status: "POSTED" } });
  revalidatePath("/painel/vendas");
}

export async function markDelivered(orderId: string) {
  const shipment = await ownShipment(orderId);
  if (!shipment) return;
  await db.shipment.update({ where: { id: shipment.id }, data: { status: "DELIVERED" } });
  revalidatePath("/painel/vendas");
}
