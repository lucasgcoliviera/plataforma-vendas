"use client";

import { useActionState, useState } from "react";
import type { Product } from "@prisma/client";
import type { FormState } from "@/app/actions/auth";
import { Field, FormError, SelectField, Submit } from "./form";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

export function ProductForm({ action, product }: { action: Action; product?: Product }) {
  const [state, formAction] = useActionState(action, undefined);
  const [type, setType] = useState(product?.type ?? "COURSE");
  const [aff, setAff] = useState(product?.affiliateEnabled ?? false);
  const fe = state?.fieldErrors;
  const v = state?.values;
  const saved = state && !state.error && !state.fieldErrors && product;

  return (
    <form action={formAction} className="space-y-6">
      <FormError error={state?.error} />
      {saved && <p className="rounded-lg bg-blue-500/10 px-3 py-2 text-sm text-blue-400">Alterações salvas.</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Tipo" name="type" value={type} onChange={(e) => setType(e.target.value as Product["type"])} disabled={!!product}>
          <option value="COURSE">Curso online</option>
          <option value="EBOOK">E-book</option>
          <option value="PHYSICAL">Produto físico</option>
        </SelectField>
        {product && <input type="hidden" name="type" value={type} />}
        <Field label="Título" name="title" defaultValue={v?.title ?? product?.title} required errors={fe?.title} />
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-gray-700">Descrição (página de vendas)</span>
        <textarea
          name="description"
          rows={6}
          defaultValue={v?.description ?? product?.description}
          className="w-full rounded-lg border border-gray-300 px-3 py-2"
          required
        />
        {fe?.description?.map((e) => <span key={e} className="block text-sm text-red-400">{e}</span>)}
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Preço (R$)"
          name="price"
          inputMode="decimal"
          defaultValue={v?.price ?? (product ? (product.priceCents / 100).toFixed(2).replace(".", ",") : "")}
          required
          errors={fe?.price}
        />
        {type !== "PHYSICAL" && (
          <SelectField label="Cobrança" name="recurrence" defaultValue={v?.recurrence ?? product?.recurrence ?? ""}>
            <option value="">Pagamento único</option>
            <option value="MONTHLY">Assinatura mensal</option>
            <option value="QUARTERLY">Assinatura trimestral</option>
            <option value="SEMIANNUALLY">Assinatura semestral</option>
            <option value="YEARLY">Assinatura anual</option>
          </SelectField>
        )}
        <SelectField label="Parcelamento máximo (pagamento único)" name="maxInstallments" defaultValue={v?.maxInstallments ?? product?.maxInstallments ?? 12}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>{n}x</option>
          ))}
        </SelectField>
        <Field label="URL da imagem de capa" name="coverUrl" type="url" defaultValue={v?.coverUrl ?? product?.coverUrl ?? ""} errors={fe?.coverUrl} />
      </div>

      {type === "PHYSICAL" && (
        <fieldset className="grid gap-4 rounded-xl border p-4 sm:grid-cols-5">
          <legend className="px-1 font-semibold">Estoque e frete</legend>
          <Field label="Estoque" name="stock" type="number" min={0} defaultValue={v?.stock ?? product?.stock ?? ""} errors={fe?.stock} />
          <Field label="Peso (g)" name="weightGrams" type="number" min={0} defaultValue={v?.weightGrams ?? product?.weightGrams ?? ""} errors={fe?.weightGrams} />
          <Field label="Altura (cm)" name="heightCm" type="number" min={0} defaultValue={v?.heightCm ?? product?.heightCm ?? ""} errors={fe?.heightCm} />
          <Field label="Largura (cm)" name="widthCm" type="number" min={0} defaultValue={v?.widthCm ?? product?.widthCm ?? ""} errors={fe?.widthCm} />
          <Field label="Comprimento (cm)" name="lengthCm" type="number" min={0} defaultValue={v?.lengthCm ?? product?.lengthCm ?? ""} errors={fe?.lengthCm} />
        </fieldset>
      )}

      <fieldset className="space-y-3 rounded-xl border p-4">
        <legend className="px-1 font-semibold">Afiliados</legend>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="affiliateEnabled" checked={aff} onChange={(e) => setAff(e.target.checked)} />
          Permitir que afiliados divulguem este produto
        </label>
        {aff ? (
          <Field
            label="Comissão do afiliado (%)"
            name="affiliateCommission"
            type="number"
            min={0}
            max={80}
            step="0.5"
            defaultValue={Number(v?.affiliateCommission) || (product?.affiliateCommissionBp ? product.affiliateCommissionBp / 100 : 30)}
            errors={fe?.affiliateCommission}
          />
        ) : (
          <input type="hidden" name="affiliateCommission" value="0" />
        )}
      </fieldset>

      <div className="max-w-xs">
        <Submit>{product ? "Salvar alterações" : "Criar produto"}</Submit>
      </div>
    </form>
  );
}
