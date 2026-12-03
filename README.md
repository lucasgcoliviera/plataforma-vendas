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
- [x] 2. Produtos (curso, e-book, físico) e página de vendas
- [x] 3. Checkout Pix/cartão/boleto com split automático
- [x] 4. Entrega: área de membros, download de e-book, frete (Melhor Envio) e estoque
- [x] 5. Afiliados
- [ ] 6. Painéis de vendas, saques e reembolsos

## Webhook do Asaas
No painel do Asaas, cadastre o webhook de cobranças apontando para `https://SEU_DOMINIO/api/webhooks/asaas`
com o mesmo token definido em `ASAAS_WEBHOOK_TOKEN`. Eventos usados: `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`,
`PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `PAYMENT_OVERDUE`, `PAYMENT_DELETED`.

## Como o dinheiro é dividido
Em cada venda, o Asaas divide automaticamente (split percentual sobre o valor líquido):
- plataforma: `PLATFORM_FEE_BP` (ex.: 1000 = 10%) fica na conta principal;
- afiliado: a comissão definida no produto, calculada sobre o valor após a taxa da plataforma;
- produtor: o restante, mais o frete.
