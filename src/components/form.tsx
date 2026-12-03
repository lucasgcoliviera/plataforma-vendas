"use client";

import { useFormStatus } from "react-dom";

export function Field({
  label,
  name,
  errors,
  ...props
}: { label: string; name: string; errors?: string[] } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <input
        name={name}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
        {...props}
      />
      {errors?.map((e) => (
        <span key={e} className="block text-sm text-red-400">{e}</span>
      ))}
    </label>
  );
}

export function SelectField({
  label,
  name,
  errors,
  children,
  ...props
}: { label: string; name: string; errors?: string[] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <select name={name} className="w-full rounded-lg border border-gray-300 px-3 py-2" {...props}>
        {children}
      </select>
      {errors?.map((e) => (
        <span key={e} className="block text-sm text-red-400">{e}</span>
      ))}
    </label>
  );
}

export function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
    >
      {pending ? "Aguarde..." : children}
    </button>
  );
}

export function FormError({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>;
}
