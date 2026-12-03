import "server-only";
import { db } from "./db";
import { appUrl, esc, sendEmail } from "./email";

// Marca o pedido como pago e libera o acesso. Idempotente: só age se ainda estiver PENDING.
export async function markOrderPaid(orderId: string) {
  const changed = await applyPaid(orderId);
  if (changed) {
    await notifyPaid(orderId).catch((e) => console.error("Falha no e-mail de compra", e));
    await afterPaidHooks(orderId).catch((e) => console.error("Falha pós-pagamento", e));
  }
  return changed;
}

async function notifyPaid(orderId: string) {
  const o = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { buyer: true, product: true } });
  const next =
    o.product.type === "PHYSICAL"
      ? "Seu pedido será enviado em breve e você receberá o código de rastreio."
      : `Seu acesso está liberado em <a href="${appUrl("/minha-conta")}">Minhas compras</a>.`;
  await sendEmail(
    o.buyer.email,
    `Compra aprovada: ${o.product.title}`,
    `<p>Olá, ${esc(o.buyer.name)}!</p><p>Seu pagamento de <b>${esc(o.product.title)}</b> foi aprovado.</p><p>${next}</p>`,
  );
}

async function applyPaid(orderId: string) {
  return db.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING" },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (updated.count === 0) return false;

    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { product: true } });
    if (order.product.type === "PHYSICAL") {
      await tx.product.update({ where: { id: order.productId }, data: { stock: { decrement: 1 } } });
    } else {
      await tx.enrollment.upsert({
        where: { userId_productId: { userId: order.buyerId, productId: order.productId } },
        create: { userId: order.buyerId, productId: order.productId },
        update: { revokedAt: null },
      });
    }
    return true;
  });
}

// Reembolso ou chargeback: remove o acesso e devolve ao estoque se ainda não foi enviado.
export async function markOrderReversed(orderId: string, status: "REFUNDED" | "CHARGEBACK") {
  let reversedHook: { producerId: string; event: string } | null = null;
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { product: true, shipment: true } });
    if (!order || order.status === status) return false;
    const wasPaid = order.status === "PAID";
    await tx.order.update({ where: { id: orderId }, data: { status } });
    if (!wasPaid) return true;
    reversedHook = { producerId: order.product.producerId, event: status === "REFUNDED" ? "purchase.refunded" : "purchase.chargeback" };

    if (order.product.type === "PHYSICAL") {
      if (order.shipment?.status === "WAITING")
        await tx.product.update({ where: { id: order.productId }, data: { stock: { increment: 1 } } });
    } else {
      await tx.enrollment.updateMany({
        where: { userId: order.buyerId, productId: order.productId },
        data: { revokedAt: new Date() },
      });
    }
    return true;
  });
  if (reversedHook) {
    const h = reversedHook as { producerId: string; event: string };
    const { dispatchEvent } = await import("./producer-webhooks");
    await dispatchEvent(h.producerId, h.event, orderId).catch(() => {});
  }
  return result;
}

export async function markOrderCanceled(orderId: string) {
  await db.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELED" } });
}

// Nota fiscal automática e webhooks do produtor
async function afterPaidHooks(orderId: string) {
  const o = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { product: { include: { producer: true } } } });
  const { issueInvoice } = await import("./invoices");
  const { dispatchEvent } = await import("./producer-webhooks");
  if (o.product.producer.nfAutoIssue) await issueInvoice(orderId);
  await dispatchEvent(o.product.producerId, "purchase.approved", orderId);
}

// Acesso vigente: sem revogação, ou com revogação agendada para o fim do período pago (assinatura cancelada)
export const activeAccess = () => ({ OR: [{ revokedAt: null }, { revokedAt: { gt: new Date() } }] });
