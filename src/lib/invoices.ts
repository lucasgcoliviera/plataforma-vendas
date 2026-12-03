import "server-only";
import { db } from "./db";
import { AsaasError, authorizeInvoice, findOrCreateCustomerIn, getInvoice, scheduleInvoice } from "./asaas";
import { decryptSecret } from "./crypto";

export async function issueInvoice(orderId: string): Promise<string | null> {
  const o = await db.order.findUnique({
    where: { id: orderId },
    include: { buyer: true, product: { include: { producer: true } }, invoice: true },
  });
  if (!o || o.status !== "PAID") return "Só é possível emitir nota de vendas pagas";
  if (o.invoice && o.invoice.status !== "ERROR") return null;
  const p = o.product.producer;
  if (!p.asaasApiKeyEnc) return "Conta de recebimento não está ativa";
  if (!p.nfServiceCode) return "Configure os dados fiscais antes de emitir";

  const apiKey = decryptSecret(p.asaasApiKeyEnc);
  const valueCents = o.amountCents - o.shippingCents;
  const description = (p.nfDescription || "Venda de {produto}").replace("{produto}", o.product.title);
  const base = { producerId: p.id, orderId: o.id, valueCents, customerName: o.buyer.name, description };
  try {
    const customer = await findOrCreateCustomerIn(apiKey, { name: o.buyer.name, email: o.buyer.email, cpfCnpj: o.buyer.cpfCnpj ?? "" });
    const inv = await scheduleInvoice(apiKey, {
      customer: customer.id,
      serviceDescription: description,
      observations: `Pedido ${o.id}`,
      value: valueCents / 100,
      deductions: 0,
      effectiveDate: new Date().toISOString().slice(0, 10),
      externalReference: o.id,
      municipalServiceCode: p.nfServiceCode,
      municipalServiceName: p.nfServiceName || p.nfServiceCode,
      taxes: { retainIss: false, iss: (p.nfIssBp ?? 0) / 100, cofins: 0, csll: 0, inss: 0, ir: 0, pis: 0 },
    });
    const auth = await authorizeInvoice(apiKey, inv.id).catch(() => inv);
    await db.invoice.upsert({
      where: { orderId: o.id },
      create: { ...base, asaasInvoiceId: inv.id, status: auth.status, pdfUrl: auth.pdfUrl ?? null },
      update: { asaasInvoiceId: inv.id, status: auth.status, pdfUrl: auth.pdfUrl ?? null, error: null },
    });
    return null;
  } catch (e) {
    const msg = e instanceof AsaasError ? e.message : "Erro ao emitir nota";
    await db.invoice.upsert({
      where: { orderId: o.id },
      create: { ...base, status: "ERROR", error: msg },
      update: { status: "ERROR", error: msg },
    });
    return msg;
  }
}

export async function refreshInvoice(invoiceId: string) {
  const inv = await db.invoice.findUnique({ where: { id: invoiceId }, include: { producer: true } });
  if (!inv?.asaasInvoiceId || !inv.producer.asaasApiKeyEnc) return;
  const r = await getInvoice(decryptSecret(inv.producer.asaasApiKeyEnc), inv.asaasInvoiceId).catch(() => null);
  if (r) await db.invoice.update({ where: { id: inv.id }, data: { status: r.status, pdfUrl: r.pdfUrl ?? inv.pdfUrl } });
}
