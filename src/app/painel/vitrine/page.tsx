import { PageHeader } from "@/components/painel/ui";
import { VitrineGrid } from "@/components/vitrine-grid";
import { requireProducer } from "@/lib/painel";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; tipo?: string }> }) {
  await requireProducer();
  const sp = await searchParams;
  return (
    <div>
      <PageHeader title="Vitrine" subtitle="Produtos abertos para afiliação. Escolha, pegue seu link e ganhe comissão." />
      <VitrineGrid {...sp} />
    </div>
  );
}
