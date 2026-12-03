import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { retryProvision, setProducerStatus } from "../actions/admin";

export default async function Page() {
  await requireUser(["ADMIN"]);
  const producers = await db.producerProfile.findMany({ include: { user: true }, orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Produtores</h1>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2">Produtor</th>
              <th className="px-4 py-2">Documento</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Asaas</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {producers.map((p) => (
              <tr key={p.id} className="border-t align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{p.displayName}</p>
                  <p className="text-gray-500">{p.user.email}</p>
                </td>
                <td className="px-4 py-3">{p.user.cpfCnpj}</td>
                <td className="px-4 py-3">{p.status}</td>
                <td className="px-4 py-3">
                  {p.asaasWalletId ? (
                    <span className="text-emerald-700">Subconta criada</span>
                  ) : (
                    <span className="text-red-600">{p.asaasError ?? "Não criada"}</span>
                  )}
                </td>
                <td className="space-x-2 whitespace-nowrap px-4 py-3">
                  {!p.asaasWalletId && (
                    <form action={retryProvision.bind(null, p.id)} className="inline">
                      <button className="rounded border px-2 py-1">Tentar de novo</button>
                    </form>
                  )}
                  {p.status !== "REJECTED" && (
                    <form action={setProducerStatus.bind(null, p.id, "REJECTED")} className="inline">
                      <button className="rounded border px-2 py-1 text-red-600">Recusar</button>
                    </form>
                  )}
                  {p.status === "REJECTED" && p.asaasWalletId && (
                    <form action={setProducerStatus.bind(null, p.id, "APPROVED")} className="inline">
                      <button className="rounded border px-2 py-1">Aprovar</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {producers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">Nenhum produtor ainda.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
