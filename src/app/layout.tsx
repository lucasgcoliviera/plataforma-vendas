import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { currentUser } from "@/lib/auth";
import { logout } from "./actions/auth";

export const metadata: Metadata = {
  title: "Plataforma de Vendas",
  description: "Venda cursos, e-books e produtos físicos",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <header className="border-b bg-white">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-lg font-bold text-emerald-700">Plataforma de Vendas</Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/vitrine" className="hidden sm:inline">Seja afiliado</Link>
              {user ? (
                <>
                  {user.role === "ADMIN" && <Link href="/admin">Admin</Link>}
                  {user.role !== "BUYER" && <Link href="/painel">Painel</Link>}
                  <Link href="/minha-conta">Minhas compras</Link>
                  <form action={logout}>
                    <button className="text-gray-500 hover:text-gray-900">Sair</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/entrar">Entrar</Link>
                  <Link href="/cadastro/produtor" className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white">
                    Quero vender
                  </Link>
                </>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
