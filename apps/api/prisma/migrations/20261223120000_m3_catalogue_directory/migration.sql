-- CreateEnum
CREATE TYPE "EquivalenceOverrideAction" AS ENUM ('CONFIRM', 'EXCLUDE');

-- CreateTable
CREATE TABLE "ListedPharmacy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "area" TEXT,
    "licenseNumber" TEXT NOT NULL,
    "searchText" TEXT NOT NULL,

    CONSTRAINT "ListedPharmacy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EquivalenceOverride" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "targetProductId" TEXT NOT NULL,
    "action" "EquivalenceOverrideAction" NOT NULL,
    "reason" TEXT,
    "adminId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EquivalenceOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogueChange" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogueChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportRun" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "totalRows" INTEGER NOT NULL,
    "created" INTEGER NOT NULL,
    "updated" INTEGER NOT NULL,
    "unchanged" INTEGER NOT NULL,
    "skipped" INTEGER NOT NULL,
    "flagged" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ListedPharmacy_area_idx" ON "ListedPharmacy"("area");

-- CreateIndex
CREATE INDEX "EquivalenceOverride_targetProductId_idx" ON "EquivalenceOverride"("targetProductId");

-- CreateIndex
CREATE INDEX "EquivalenceOverride_updatedAt_idx" ON "EquivalenceOverride"("updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "EquivalenceOverride_productId_targetProductId_key" ON "EquivalenceOverride"("productId", "targetProductId");

-- CreateIndex
CREATE INDEX "CatalogueChange_productId_createdAt_idx" ON "CatalogueChange"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "ImportRun_createdAt_idx" ON "ImportRun"("createdAt");

-- CreateIndex
CREATE INDEX "Product_normalizedName_idx" ON "Product"("normalizedName");

-- AddForeignKey
ALTER TABLE "EquivalenceOverride" ADD CONSTRAINT "EquivalenceOverride_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquivalenceOverride" ADD CONSTRAINT "EquivalenceOverride_targetProductId_fkey" FOREIGN KEY ("targetProductId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquivalenceOverride" ADD CONSTRAINT "EquivalenceOverride_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogueChange" ADD CONSTRAINT "CatalogueChange_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogueChange" ADD CONSTRAINT "CatalogueChange_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportRun" ADD CONSTRAINT "ImportRun_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

