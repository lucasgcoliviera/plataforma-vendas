import { requireUser } from "@/lib/auth";

export default async function Page() {
  const user = await requireUser();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Minhas compras</h1>
      <p className="text-gray-600">Olá, {user.name}. Seus cursos, e-books e pedidos aparecerão aqui.</p>
    </div>
  );
}
