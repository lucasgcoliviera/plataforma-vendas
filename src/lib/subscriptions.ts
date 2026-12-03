import "server-only";
import { db } from "./db";
import { cancelSubscription as asaasCancel } from "./asaas";
import { computeSplit } from "./pricing";

// Cobranças seguintes de uma assinatura chegam pelo webhook: criamos o pedido correspondente.
export async function orderForSubscriptionPayment(asaasSubscriptionId: string, paymentId: string, dueDate?: string) {
  const existing = await db.order.findUnique({ where: { asaasPaymentId: paymentId } });
  if (existing) return existing;
  const sub = await db.subscription.findUnique({ where: { asaasSubscriptionId }, include: { product: true } });
  if (!sub) return null;
  const split = computeSplit(sub.valueCents, sub.product.affiliateCommissionBp, !!sub.affiliationId);
  const order = await db.order.create({
    data: {
      buyerId: sub.buyerId,
      productId: sub.productId,
      subscriptionId: sub.id,
      affiliationId: sub.affiliationId,
      paymentMethod: sub.paymentMethod,
      amountCents: sub.valueCents,
      platformFeeCents: split.platformFeeCents,
      affiliateCents: split.affiliateCents,
      producerCents: split.producerCents,
      asaasPaymentId: paymentId,
      asaasCustomerId: sub.asaasCustomerId,
    },
  });
  if (dueDate) await db.subscription.update({ where: { id: sub.id }, data: { nextDueDate: new Date(dueDate) } });
  return order;
}

export async function setSubscriptionPaid(subscriptionId: string) {
  await db.subscription.updateMany({ where: { id: subscriptionId, status: { not: "CANCELED" } }, data: { status: "ACTIVE" } });
}

// Cobrança vencida: suspende o acesso até pagar
export async function setSubscriptionOverdue(subscriptionId: string) {
  const sub = await db.subscription.findUnique({ where: { id: subscriptionId } });
  if (!sub || sub.status === "CANCELED") return;
  await db.subscription.update({ where: { id: sub.id }, data: { status: "OVERDUE" } });
  await db.enrollment.updateMany({ where: { userId: sub.buyerId, productId: sub.productId }, data: { revokedAt: new Date() } });
}

// Cancelamento: para as cobranças e mantém o acesso até o fim do período já pago
export async function cancelSubscriptionById(subscriptionId: string) {
  const sub = await db.subscription.findUnique({ where: { id: subscriptionId }, include: { product: true } });
  if (!sub || sub.status === "CANCELED") return false;
  if (sub.asaasSubscriptionId) await asaasCancel(sub.asaasSubscriptionId).catch((e) => console.error("Falha ao cancelar no Asaas", e));
  const until = sub.status === "ACTIVE" && sub.nextDueDate && sub.nextDueDate > new Date() ? sub.nextDueDate : new Date();
  await db.$transaction([
    db.subscription.update({ where: { id: sub.id }, data: { status: "CANCELED", canceledAt: new Date() } }),
    db.enrollment.updateMany({ where: { userId: sub.buyerId, productId: sub.productId }, data: { revokedAt: until } }),
    db.order.updateMany({ where: { subscriptionId: sub.id, status: "PENDING" }, data: { status: "CANCELED" } }),
  ]);
  const { sendWebhook } = await import("./producer-webhooks");
  await sendWebhook(sub.product.producerId, "subscription.canceled", {
    event: "subscription.canceled",
    created_at: new Date().toISOString(),
    data: { subscription_id: sub.id, product_id: sub.productId, access_until: until },
  }).catch(() => {});
  return true;
}
