"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { issueInvoice, refreshInvoice } from "@/lib/invoices";
import { requireProducer } from "@/lib/painel";
import type { FormState } from "./auth";

export async function issueInvoiceForOrder(orderId: string) {
  const { producer } = await requireProducer();
  const order = await db.order.findFirst({ where: { id: orderId, product: { producerId: producer.id } } });
  if (!order) return;
  await issueInvoice(order.id);
  revalidatePath(`/painel/vendas/${orderId}`);
  revalidatePath("/painel/nota-fiscal");
}

export async function issuePendingInvoices() {
  const { producer } = await requireProducer();
  const orders = await db.order.findMany({
    where: { status: "PAID", product: { producerId: producer.id }, invoice: null },
    select: { id: true },
    take: 50,
  });
  for (const o of orders) await issueInvoice(o.id);
  revalidatePath("/painel/nota-fiscal");
}

export async function retryInvoice(invoiceId: string) {
  const { producer } = await requireProducer();
  const inv = await db.invoice.findFirst({ where: { id: invoiceId, producerId: producer.id } });
  if (!inv?.orderId) return;
  if (inv.status === "ERROR") await issueInvoice(inv.orderId);
  else await refreshInvoice(inv.id);
  revalidatePath("/painel/nota-fiscal");
}

const settingsSchema = z.object({
  nfServiceCode: z.string().trim().min(1, "Informe o código do serviço").max(30),
  nfServiceName: z.string().trim().max(200).optional(),
  nfIss: z.coerce.number().min(0).max(5, "ISS entre 0% e 5%"),
  nfDescription: z.string().trim().max(500).optional(),
  nfAutoIssue: z.preprocess((v) => v === "on", z.boolean()),
});

export async function saveInvoiceSettings(_: FormState, formData: FormData): Promise<FormState> {
  const { producer } = await requireProducer();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;
  await db.producerProfile.update({
    where: { id: producer.id },
    data: {
      nfServiceCode: d.nfServiceCode,
      nfServiceName: d.nfServiceName || null,
      nfIssBp: Math.round(d.nfIss * 100),
      nfDescription: d.nfDescription || null,
      nfAutoIssue: d.nfAutoIssue,
    },
  });
  revalidatePath("/painel/nota-fiscal/configuracoes");
  return { values: { ok: "1" } };
}
