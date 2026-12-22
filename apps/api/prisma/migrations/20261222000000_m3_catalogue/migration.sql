-- CreateEnum
CREATE TYPE "MedicineForm" AS ENUM ('TABLET', 'CAPSULE', 'SYRUP', 'SUSPENSION', 'INJECTION', 'CREAM', 'OINTMENT', 'DROPS', 'GEL', 'SPRAY', 'SACHET', 'SUPPOSITORY', 'INHALER', 'OTHER');

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "tradeName" TEXT NOT NULL,
    "tradeNameAr" TEXT,
    "normalizedName" TEXT NOT NULL,
    "normalizedNameAr" TEXT,
    "searchText" TEXT NOT NULL,
    "strength" TEXT,
    "form" "MedicineForm" NOT NULL DEFAULT 'OTHER',
    "packSize" INTEGER,
    "price" DECIMAL(12,2),
    "requiresPrescription" BOOLEAN,
    "barcode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActiveIngredient" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,

    CONSTRAINT "ActiveIngredient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductIngredient" (
    "productId" TEXT NOT NULL,
    "activeIngredientId" TEXT NOT NULL,

    CONSTRAINT "ProductIngredient_pkey" PRIMARY KEY ("productId","activeIngredientId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Product_barcode_key" ON "Product"("barcode");

-- CreateIndex
CREATE INDEX "Product_form_strength_idx" ON "Product"("form", "strength");

-- CreateIndex
CREATE UNIQUE INDEX "ActiveIngredient_normalizedName_key" ON "ActiveIngredient"("normalizedName");

-- CreateIndex
CREATE INDEX "ProductIngredient_activeIngredientId_idx" ON "ProductIngredient"("activeIngredientId");

-- AddForeignKey
ALTER TABLE "ProductIngredient" ADD CONSTRAINT "ProductIngredient_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductIngredient" ADD CONSTRAINT "ProductIngredient_activeIngredientId_fkey" FOREIGN KEY ("activeIngredientId") REFERENCES "ActiveIngredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

