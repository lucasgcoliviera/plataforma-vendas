import { ResetForm } from "./form";

export const metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <div className="mx-auto max-w-sm rounded-xl border bg-white p-6">
      <h1 className="mb-6 text-2xl font-bold">Criar nova senha</h1>
      <ResetForm token={token} />
    </div>
  );
}
