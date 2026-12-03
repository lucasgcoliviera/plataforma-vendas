"use client";

import { useActionState, useState } from "react";
import { checkout } from "@/app/actions/checkout";
import { Field, FormError, SelectField, Submit } from "@/components/form";
import { brl } from "@/lib/format";

type Props = {
  slug: string;
  refCode?: string;
  physical: boolean;
  priceCents: number;
  shippingCents: number;
  maxInstallments: number;
  defaults: { name?: string; email?: string; cpfCnpj?: string; phone?: string };
};

const methods = [
  { id: "PIX", label: "Pix" },
  { id: "CREDIT_CARD", label: "Cartão" },
  { id: "BOLETO", label: "Boleto" },
] as const;

export function CheckoutForm({ slug, refCode, physical, priceCents, shippingCents, maxInstallments, defaults }: Props) {
  const [state, action] = useActionState(checkout.bind(null, slug, refCode), undefined);
  const [method, setMethod] = useState<string>(state?.values?.method ?? "PIX");
  const [installments, setInstallments] = useState(state?.values?.installments ?? "1");
  const fe = state?.fieldErrors;
  const v: Record<string, string | undefined> = { ...defaults, ...state?.values };
  const total = priceCents + (physical ? shippingCents : 0);

  return (
    <form action={action} className="space-y-6">
      <FormError error={state?.error} />
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Seus dados</legend>
        <Field label="Nome completo" name="name" defaultValue={v.name} required errors={fe?.name} />
        <Field label="E-mail" name="email" type="email" defaultValue={v.email} required errors={fe?.email} />
        <Field label="CPF ou CNPJ" name="cpfCnpj" defaultValue={v.cpfCnpj} required errors={fe?.cpfCnpj} />
        <Field label="Celular com DDD" name="phone" defaultValue={v.phone} required errors={fe?.phone} />
      </fieldset>

      {physical && (
        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 font-semibold">Endereço de entrega</legend>
          <Field label="CEP" name="postalCode" defaultValue={v.postalCode} required errors={fe?.postalCode} />
          <div className="sm:col-span-2">
            <Field label="Endereço" name="address" defaultValue={v.address} required errors={fe?.address} />
          </div>
          <Field label="Número" name="addressNumber" defaultValue={v.addressNumber} required errors={fe?.addressNumber} />
          <Field label="Complemento" name="complement" defaultValue={v.complement} errors={fe?.complement} />
          <Field label="Bairro" name="province" defaultValue={v.province} required errors={fe?.province} />
          <div className="sm:col-span-2">
            <Field label="Cidade" name="city" defaultValue={v.city} required errors={fe?.city} />
          </div>
          <Field label="UF" name="state" maxLength={2} defaultValue={v.state} required errors={fe?.state} />
        </fieldset>
      )}

      <fieldset className="space-y-4">
        <legend className="mb-2 font-semibold">Pagamento</legend>
        <input type="hidden" name="method" value={method} />
        <div className="grid grid-cols-3 gap-2">
          {methods.map((m) => (
            <button
              type="button"
              key={m.id}
              onClick={() => setMethod(m.id)}
              className={`rounded-lg border px-3 py-2 font-medium ${method === m.id ? "border-emerald-600 bg-emerald-50 text-emerald-800" : ""}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {method === "CREDIT_CARD" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome impresso no cartão" name="cardHolder" defaultValue={v.cardHolder} autoComplete="cc-name" errors={fe?.cardHolder} />
            <Field label="Número do cartão" name="cardNumber" inputMode="numeric" autoComplete="cc-number" errors={fe?.cardNumber} />
            <Field label="Validade (MM/AA)" name="cardExpiry" placeholder="MM/AA" autoComplete="cc-exp" errors={fe?.cardExpiry} />
            <Field label="CVV" name="cardCvv" inputMode="numeric" autoComplete="cc-csc" errors={fe?.cardCvv} />
            {!physical && (
              <>
                <Field label="CEP do titular" name="holderPostalCode" defaultValue={v.holderPostalCode} errors={fe?.holderPostalCode} />
                <Field label="Número do endereço do titular" name="holderAddressNumber" defaultValue={v.holderAddressNumber} errors={fe?.holderAddressNumber} />
              </>
            )}
            <SelectField label="Parcelas" name="installments" value={installments} onChange={(e) => setInstallments(e.target.value)}>
              {Array.from({ length: maxInstallments }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}x de {brl(Math.ceil(total / n))} sem juros
                </option>
              ))}
            </SelectField>
          </div>
        )}
        {method === "PIX" && <p className="text-sm text-gray-600">O QR Code aparece na próxima tela. Aprovação na hora.</p>}
        {method === "BOLETO" && <p className="text-sm text-gray-600">Vence em 3 dias. A liberação ocorre após a compensação.</p>}
      </fieldset>

      <div className="space-y-1 rounded-xl bg-gray-50 p-4 text-sm">
        <div className="flex justify-between"><span>Produto</span><span>{brl(priceCents)}</span></div>
        {physical && <div className="flex justify-between"><span>Frete</span><span>{brl(shippingCents)}</span></div>}
        <div className="flex justify-between text-base font-bold"><span>Total</span><span>{brl(total)}</span></div>
      </div>
      <Submit>Finalizar compra</Submit>
    </form>
  );
}
