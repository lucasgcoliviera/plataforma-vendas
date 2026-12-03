"use client";

import { useActionState, useState } from "react";
import { activateReceiving, registerProducer } from "../../actions/auth";
import { Field, FormError, SelectField, Submit } from "@/components/form";

export function ProducerForm({ mode = "register", next }: { mode?: "register" | "activate"; next?: string }) {
  const [state, action] = useActionState(mode === "register" ? registerProducer : activateReceiving, undefined);
  const [doc, setDoc] = useState("");
  const fe = state?.fieldErrors;
  const v = state?.values;
  const isCnpj = doc.replace(/\D/g, "").length > 11;

  return (
    <form action={action} className="space-y-6">
      <FormError error={state?.error} />
      {next && <input type="hidden" name="next" value={next} />}
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">{mode === "register" ? "Acesso" : "Identificação"}</legend>
        {mode === "register" && (
          <>
            <Field label="Nome completo (titular)" name="name" defaultValue={v?.name} required errors={fe?.name} />
            <Field label="E-mail" name="email" defaultValue={v?.email} type="email" required errors={fe?.email} />
            <Field label="Senha" name="password" type="password" minLength={8} required errors={fe?.password} />
          </>
        )}
        <Field label="Nome público (marca)" name="displayName" defaultValue={v?.displayName} required errors={fe?.displayName} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Dados para recebimento</legend>
        <Field label="CPF ou CNPJ" name="cpfCnpj" required value={doc} onChange={(e) => setDoc(e.target.value)} errors={fe?.cpfCnpj} />
        <Field label="Celular com DDD" name="phone" defaultValue={v?.phone} required errors={fe?.phone} />
        {isCnpj ? (
          <SelectField label="Tipo de empresa" name="companyType" defaultValue={v?.companyType ?? ""} errors={fe?.companyType}>
            <option value="" disabled>Selecione</option>
            <option value="MEI">MEI</option>
            <option value="LIMITED">Limitada</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="ASSOCIATION">Associação</option>
          </SelectField>
        ) : (
          <Field label="Data de nascimento" name="birthDate" defaultValue={v?.birthDate} type="date" errors={fe?.birthDate} />
        )}
        <Field label="Renda/faturamento mensal (R$)" name="incomeValue" defaultValue={v?.incomeValue} type="number" min={1} required errors={fe?.incomeValue} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Endereço</legend>
        <Field label="CEP" name="postalCode" defaultValue={v?.postalCode} required errors={fe?.postalCode} />
        <Field label="Endereço" name="address" defaultValue={v?.address} required errors={fe?.address} />
        <Field label="Número" name="addressNumber" defaultValue={v?.addressNumber} required errors={fe?.addressNumber} />
        <Field label="Bairro" name="province" defaultValue={v?.province} required errors={fe?.province} />
      </fieldset>

      <p className="text-sm text-gray-500">
        Ao se cadastrar, criamos sua conta de recebimento no Asaas. O valor das suas vendas cai direto nela.
      </p>
      <Submit>{mode === "register" ? "Criar conta de produtor" : "Ativar conta de recebimento"}</Submit>
    </form>
  );
}
