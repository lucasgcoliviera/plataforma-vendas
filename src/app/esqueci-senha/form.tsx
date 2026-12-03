"use client";

import { useActionState } from "react";
import { requestReset } from "../actions/password";
import { Field, FormError, Submit } from "@/components/form";

export function ResetRequestForm() {
  const [state, action] = useActionState(requestReset, undefined);
  if (state?.values?.sent)
    return <p className="rounded-lg bg-emerald-50 p-3 text-emerald-800">Se o e-mail estiver cadastrado, você receberá um link em instantes.</p>;
  return (
    <form action={action} className="space-y-4">
      <FormError error={state?.error} />
      <Field label="E-mail" name="email" type="email" required errors={state?.fieldErrors?.email} />
      <Submit>Enviar link</Submit>
    </form>
  );
}
