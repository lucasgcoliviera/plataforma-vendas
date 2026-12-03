import "server-only";
import { db } from "./db";
import { AsaasError, asaasConfigured, createSubaccount } from "./asaas";
import { encryptSecret } from "./crypto";

// Cria a subconta Asaas do produtor e guarda walletId/apiKey. Idempotente.
export async function provisionProducerAccount(producerId: string) {
  const p = await db.producerProfile.findUniqueOrThrow({ where: { id: producerId }, include: { user: true } });
  if (p.asaasWalletId) return p;

  if (!asaasConfigured()) {
    return db.producerProfile.update({
      where: { id: p.id },
      data: { asaasError: "Integração Asaas ainda não configurada (ASAAS_API_KEY)" },
    });
  }

  try {
    const acc = await createSubaccount({
      name: p.user.name,
      email: p.user.email,
      cpfCnpj: p.user.cpfCnpj!,
      birthDate: p.birthDate?.toISOString().slice(0, 10),
      companyType: p.companyType ?? undefined,
      mobilePhone: p.user.phone!,
      incomeValue: p.incomeValue ?? 0,
      address: p.address!,
      addressNumber: p.addressNumber!,
      province: p.province!,
      postalCode: p.postalCode!,
    });
    return db.producerProfile.update({
      where: { id: p.id },
      data: {
        asaasAccountId: acc.id,
        asaasWalletId: acc.walletId,
        asaasApiKeyEnc: encryptSecret(acc.apiKey),
        asaasError: null,
        status: "APPROVED",
      },
    });
  } catch (e) {
    const msg = e instanceof AsaasError ? e.message : "Erro inesperado ao criar subconta";
    console.error("Falha ao criar subconta Asaas", e);
    return db.producerProfile.update({ where: { id: p.id }, data: { asaasError: msg } });
  }
}
