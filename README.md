# Plataforma de Vendas

Marketplace onde produtores vendem cursos, e-books e produtos físicos, com pagamento e split via Asaas.

## Stack
Next.js 15 (App Router) + TypeScript, PostgreSQL + Prisma, Tailwind, Asaas (subcontas + split).

## Rodando localmente
```bash
cp .env.example .env        # preencha SESSION_SECRET e ENCRYPTION_KEY (openssl rand -base64 32)
npm install
npm run db:migrate
ADMIN_EMAIL=voce@email.com ADMIN_PASSWORD=umasenha npm run db:seed
npm run dev
```

Para criar as subcontas dos produtores, gere uma chave de API no [sandbox do Asaas](https://sandbox.asaas.com) e coloque em `ASAAS_API_KEY`.

## Etapas
- [x] 1. Cadastro de produtores (com subconta Asaas), compradores e admin
- [ ] 2. Produtos (curso, e-book, físico) e página de vendas
- [ ] 3. Checkout Pix/cartão/boleto com split automático
- [ ] 4. Entrega: área de membros, download de e-book, frete (Melhor Envio) e estoque
- [ ] 5. Afiliados
- [ ] 6. Painéis de vendas, saques e reembolsos
