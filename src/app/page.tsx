import Link from "next/link";

export default function Home() {
  return (
    <section className="py-16 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Venda seus produtos digitais e físicos</h1>
      <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600">
        Cursos, e-books e produtos físicos com checkout em Pix, cartão e boleto, área de membros, afiliados e
        recebimento direto na sua conta.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/cadastro/produtor" className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white">
          Começar a vender
        </Link>
        <Link href="/cadastro" className="rounded-lg border px-5 py-3 font-semibold">Criar conta de comprador</Link>
      </div>
    </section>
  );
}
