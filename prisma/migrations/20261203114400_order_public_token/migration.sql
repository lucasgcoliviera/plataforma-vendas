-- AlterTable
ALTER TABLE "public"."Order" ADD COLUMN     "bankSlipUrl" TEXT,
ADD COLUMN     "invoiceUrl" TEXT,
ADD COLUMN     "publicToken" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Order_publicToken_key" ON "public"."Order"("publicToken");

