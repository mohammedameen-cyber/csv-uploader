/*
  Warnings:

  - A unique constraint covering the columns `[sku]` on the table `Stock` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Stock_sku_key" ON "Stock"("sku");
