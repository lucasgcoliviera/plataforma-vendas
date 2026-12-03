import { VitrineGrid } from "@/components/vitrine-grid";

export const metadata = { title: "Vitrine de afiliados" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; tipo?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Vitrine de afiliados</h1>
        <p className="text-gray-600">Escolha produtos para divulgar e ganhe comissão em cada venda feita pelo seu link.</p>
      </div>
      <VitrineGrid {...sp} />
    </div>
  );
}
