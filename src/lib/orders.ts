import "server-only";
import { db } from "./db";

// Marca o pedido como pago e libera o acesso. Idempotente: só age se ainda estiver PENDING.
export async function markOrderPaid(orderId: string) {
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
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { product: true, shipment: true } });
    if (!order || order.status === status) return false;
    const wasPaid = order.status === "PAID";
    await tx.order.update({ where: { id: orderId }, data: { status } });
    if (!wasPaid) return true;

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
}

export async function markOrderCanceled(orderId: string) {
  await db.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELED" } });
}
