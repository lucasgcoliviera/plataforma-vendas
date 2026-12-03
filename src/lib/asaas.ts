import "server-only";

// Cliente mínimo da API Asaas v3. Docs: https://docs.asaas.com/reference
const BASE = process.env.ASAAS_API_URL ?? "https://api-sandbox.asaas.com/v3";

export class AsaasError extends Error {
  constructor(message: string, public status: number, public body: unknown) {
    super(message);
  }
}

export function asaasConfigured() {
  return Boolean(process.env.ASAAS_API_KEY);
}

export async function asaas<T>(path: string, init: RequestInit = {}, apiKey = process.env.ASAAS_API_KEY): Promise<T> {
  if (!apiKey) throw new AsaasError("ASAAS_API_KEY não configurada", 0, null);
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "plataforma-vendas",
      access_token: apiKey,
      ...init.headers,
    },
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (body as { errors?: { description: string }[] })?.errors?.map((e) => e.description).join("; ") ??
      `Erro Asaas ${res.status}`;
    throw new AsaasError(msg, res.status, body);
  }
  return body as T;
}

export type CreateSubaccountInput = {
  name: string;
  email: string;
  cpfCnpj: string;
  birthDate?: string; // YYYY-MM-DD, obrigatório para CPF
  companyType?: string; // obrigatório para CNPJ
  mobilePhone: string;
  incomeValue: number;
  address: string;
  addressNumber: string;
  province: string;
  postalCode: string;
};

export type Subaccount = { id: string; walletId: string; apiKey: string };

// Cria a subconta do produtor; o walletId retornado é usado no split das vendas.
export function createSubaccount(input: CreateSubaccountInput) {
  return asaas<Subaccount>("/accounts", { method: "POST", body: JSON.stringify(input) });
}

export type AsaasCustomer = { id: string };

export function createCustomer(input: { name: string; email: string; cpfCnpj: string; mobilePhone?: string }) {
  return asaas<AsaasCustomer>("/customers", {
    method: "POST",
    body: JSON.stringify({ ...input, notificationDisabled: true }),
  });
}

export type SplitRule = { walletId: string; percentualValue: number };

export type CreatePaymentInput = {
  customer: string;
  billingType: "PIX" | "BOLETO" | "CREDIT_CARD";
  value?: number;
  totalValue?: number;
  installmentCount?: number;
  dueDate: string;
  description: string;
  externalReference: string;
  split: SplitRule[];
  creditCard?: { holderName: string; number: string; expiryMonth: string; expiryYear: string; ccv: string };
  creditCardHolderInfo?: {
    name: string;
    email: string;
    cpfCnpj: string;
    postalCode: string;
    addressNumber: string;
    phone: string;
  };
  remoteIp?: string;
};

export type AsaasPayment = {
  id: string;
  status: string;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  installment?: string;
};

export function createPayment(input: CreatePaymentInput) {
  return asaas<AsaasPayment>("/payments", { method: "POST", body: JSON.stringify(input) });
}

export function getPixQrCode(paymentId: string) {
  return asaas<{ encodedImage: string; payload: string; expirationDate: string }>(`/payments/${paymentId}/pixQrCode`);
}

export function refundPayment(paymentId: string) {
  return asaas<AsaasPayment>(`/payments/${paymentId}/refund`, { method: "POST", body: "{}" });
}

export function refundInstallment(installmentId: string) {
  return asaas<unknown>(`/installments/${installmentId}/refund`, { method: "POST", body: "{}" });
}

// Chamadas feitas com a apiKey da subconta do produtor/afiliado
export function getBalance(apiKey: string) {
  return asaas<{ balance: number }>("/finance/balance", {}, apiKey);
}

export type PixKeyType = "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "EVP";

export function createPixTransfer(apiKey: string, input: { value: number; pixAddressKey: string; pixAddressKeyType: PixKeyType }) {
  return asaas<{ id: string; status: string }>(
    "/transfers",
    { method: "POST", body: JSON.stringify({ ...input, operationType: "PIX" }) },
    apiKey,
  );
}

// ---------- Assinaturas ----------
export type CreateSubscriptionInput = Omit<CreatePaymentInput, "value" | "totalValue" | "installmentCount" | "dueDate"> & {
  value: number;
  nextDueDate: string;
  cycle: string;
};

export function createSubscription(input: CreateSubscriptionInput) {
  return asaas<{ id: string; status: string; nextDueDate: string }>("/subscriptions", { method: "POST", body: JSON.stringify(input) });
}

export function listSubscriptionPayments(subscriptionId: string) {
  return asaas<{ data: AsaasPayment[] }>(`/subscriptions/${subscriptionId}/payments`);
}

export function cancelSubscription(subscriptionId: string) {
  return asaas<{ deleted: boolean }>(`/subscriptions/${subscriptionId}`, { method: "DELETE" });
}

// ---------- Nota fiscal (NFS-e), emitida pela subconta do produtor ----------
export type AsaasInvoice = { id: string; status: string; pdfUrl?: string | null };

export function findOrCreateCustomerIn(apiKey: string, c: { name: string; email: string; cpfCnpj: string }) {
  return asaas<{ data: { id: string }[] }>(`/customers?cpfCnpj=${encodeURIComponent(c.cpfCnpj)}`, {}, apiKey).then((r) =>
    r.data[0] ? r.data[0] : asaas<{ id: string }>("/customers", { method: "POST", body: JSON.stringify({ ...c, notificationDisabled: true }) }, apiKey),
  );
}

export function scheduleInvoice(
  apiKey: string,
  input: {
    customer: string;
    serviceDescription: string;
    observations: string;
    value: number;
    deductions: number;
    effectiveDate: string;
    externalReference?: string;
    municipalServiceCode: string;
    municipalServiceName: string;
    taxes: { retainIss: boolean; iss: number; cofins: number; csll: number; inss: number; ir: number; pis: number };
  },
) {
  return asaas<AsaasInvoice>("/invoices", { method: "POST", body: JSON.stringify(input) }, apiKey);
}

export function authorizeInvoice(apiKey: string, id: string) {
  return asaas<AsaasInvoice>(`/invoices/${id}/authorize`, { method: "POST", body: "{}" }, apiKey);
}

export function getInvoice(apiKey: string, id: string) {
  return asaas<AsaasInvoice>(`/invoices/${id}`, {}, apiKey);
}
