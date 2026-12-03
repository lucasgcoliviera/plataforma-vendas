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
