import Link from "next/link";
import { LoginForm } from "./login-form";

export default function Page() {
  return (
    <div className="mx-auto max-w-sm rounded-xl border bg-white p-6">
      <h1 className="mb-6 text-2xl font-bold">Entrar</h1>
      <LoginForm />
      <p className="mt-4 text-center text-sm text-gray-600">
        Não tem conta? <Link href="/cadastro" className="text-emerald-700">Cadastre-se</Link>
      </p>
    </div>
  );
}
