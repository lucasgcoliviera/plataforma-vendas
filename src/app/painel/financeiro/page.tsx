import { fetchBalance } from "@/app/actions/finance";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { WithdrawForm } from "./withdraw-form";

export default async function Page() {
  const user = await requireUser(["PRODUCER", "ADMIN"]);
  const [balance, withdrawals] = await Promise.all([
    fetchBalance(),
    db.withdrawal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Financeiro</h1>
      <div className="rounded-xl border bg-white p-6">
        <p className="text-sm text-gray-500">Saldo disponível na sua conta Asaas</p>
        <p className="mt-1 text-3xl font-bold">{balance === null ? "—" : brl(balance)}</p>
        <p className="mt-1 text-xs text-gray-500">
          Pix e boleto ficam disponíveis após a compensação; cartão, conforme o prazo de recebimento do Asaas.
        </p>
      </div>
      <div className="rounded-xl border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Sacar</h2>
        <WithdrawForm />
      </div>
      <div className="rounded-xl border bg-white">
        <h2 className="border-b px-4 py-3 font-semibold">Saques</h2>
        {withdrawals.map((w) => (
          <div key={w.id} className="flex justify-between border-b px-4 py-2 text-sm last:border-0">
            <span>
              {w.createdAt.toLocaleDateString("pt-BR")} · Pix {w.pixKey}
              {w.error && <span className="block text-red-600">{w.error}</span>}
            </span>
            <span className="text-right">
              <b>{brl(w.valueCents)}</b>
              <span className="block text-gray-500">{w.status}</span>
            </span>
          </div>
        ))}
        {withdrawals.length === 0 && <p className="px-4 py-4 text-sm text-gray-500">Nenhum saque ainda.</p>}
      </div>
    </div>
  );
}
