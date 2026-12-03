"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AsaasError, createPixTransfer, getBalance, type PixKeyType } from "@/lib/asaas";
import { decryptSecret } from "@/lib/crypto";
import { guaranteeDays, refundOrder } from "@/lib/refunds";
import type { FormState } from "./auth";

export async function producerRefund(orderId: string) {
  const user = await requireUser(["PRODUCER"]);
  const order = await db.order.findFirst({ where: { id: orderId, product: { producerId: user.producer!.id } } });
  if (!order) return;
  await refundOrder(order.id);
  revalidatePath("/painel/vendas");
}

export async function buyerRefund(orderId: string) {
  const user = await requireUser();
  const order = await db.order.findFirst({ where: { id: orderId, buyerId: user.id, status: "PAID" }, include: { product: true } });
  if (!order || order.refundRequestedAt) return;
  const withinGuarantee = order.paidAt && Date.now() - order.paidAt.getTime() <= guaranteeDays() * 86400000;

  // Digital dentro da garantia: reembolso automático. Físico: pedido vai para o produtor decidir.
  if (order.product.type !== "PHYSICAL" && withinGuarantee) await refundOrder(order.id);
  else await db.order.update({ where: { id: order.id }, data: { refundRequestedAt: new Date() } });
  revalidatePath("/minha-conta");
}

async function subaccountKey() {
  const user = await requireUser(["PRODUCER", "ADMIN"]);
  const enc = user.producer?.asaasApiKeyEnc;
  return { user, apiKey: enc ? decryptSecret(enc) : null };
}

export async function fetchBalance() {
  const { apiKey } = await subaccountKey();
  if (!apiKey) return null;
  return getBalance(apiKey).then((b) => Math.round(b.balance * 100)).catch(() => null);
}

const withdrawSchema = z.object({
  value: z
    .string()
    .transform((v) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100))
    .refine((c) => Number.isFinite(c) && c >= 100, "Valor mínimo de R$ 1,00"),
  pixKeyType: z.enum(["CPF", "CNPJ", "EMAIL", "PHONE", "EVP"]),
  pixKey: z.string().trim().min(3, "Informe a chave Pix").max(100),
});

export async function withdraw(_: FormState, formData: FormData): Promise<FormState> {
  const { user, apiKey } = await subaccountKey();
  if (!apiKey) return { error: "Sua conta de recebimento ainda não está ativa" };
  const parsed = withdrawSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const balance = await getBalance(apiKey).catch(() => null);
  if (balance && d.value > Math.round(balance.balance * 100)) return { error: "Saldo insuficiente" };

  try {
    const t = await createPixTransfer(apiKey, {
      value: d.value / 100,
      pixAddressKey: d.pixKey,
      pixAddressKeyType: d.pixKeyType as PixKeyType,
    });
    await db.withdrawal.create({
      data: { userId: user.id, valueCents: d.value, pixKey: d.pixKey, pixKeyType: d.pixKeyType, asaasTransferId: t.id, status: t.status },
    });
  } catch (e) {
    const msg = e instanceof AsaasError ? e.message : "Não foi possível solicitar o saque";
    await db.withdrawal.create({
      data: { userId: user.id, valueCents: d.value, pixKey: d.pixKey, pixKeyType: d.pixKeyType, status: "FAILED", error: msg },
    });
    return { error: msg };
  }
  revalidatePath("/painel/financeiro");
  return { values: { ok: "1" } };
}
