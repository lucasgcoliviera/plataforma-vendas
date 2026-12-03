"use client";

import { useActionState, useState } from "react";
import { registerProducer } from "../../actions/auth";
import { Field, FormError, SelectField, Submit } from "@/components/form";

export function ProducerForm() {
  const [state, action] = useActionState(registerProducer, undefined);
  const [doc, setDoc] = useState("");
  const fe = state?.fieldErrors;
  const isCnpj = doc.replace(/\D/g, "").length > 11;

  return (
    <form action={action} className="space-y-6">
      <FormError error={state?.error} />
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Acesso</legend>
        <Field label="Nome completo (titular)" name="name" required errors={fe?.name} />
        <Field label="E-mail" name="email" type="email" required errors={fe?.email} />
        <Field label="Senha" name="password" type="password" minLength={8} required errors={fe?.password} />
        <Field label="Nome público (marca)" name="displayName" required errors={fe?.displayName} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Dados para recebimento</legend>
        <Field label="CPF ou CNPJ" name="cpfCnpj" required value={doc} onChange={(e) => setDoc(e.target.value)} errors={fe?.cpfCnpj} />
        <Field label="Celular com DDD" name="phone" required errors={fe?.phone} />
        {isCnpj ? (
          <SelectField label="Tipo de empresa" name="companyType" defaultValue="" errors={fe?.companyType}>
            <option value="" disabled>Selecione</option>
            <option value="MEI">MEI</option>
            <option value="LIMITED">Limitada</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="ASSOCIATION">Associação</option>
          </SelectField>
        ) : (
          <Field label="Data de nascimento" name="birthDate" type="date" errors={fe?.birthDate} />
        )}
        <Field label="Renda/faturamento mensal (R$)" name="incomeValue" type="number" min={1} required errors={fe?.incomeValue} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Endereço</legend>
        <Field label="CEP" name="postalCode" required errors={fe?.postalCode} />
        <Field label="Endereço" name="address" required errors={fe?.address} />
        <Field label="Número" name="addressNumber" required errors={fe?.addressNumber} />
        <Field label="Bairro" name="province" required errors={fe?.province} />
      </fieldset>

      <p className="text-sm text-gray-500">
        Ao se cadastrar, criamos sua conta de recebimento no Asaas. O valor das suas vendas cai direto nela.
      </p>
      <Submit>Criar conta de produtor</Submit>
    </form>
  );
}
