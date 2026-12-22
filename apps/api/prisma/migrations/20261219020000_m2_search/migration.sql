-- CreateTable
CREATE TABLE "RecentSearch" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecentSearch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarcodeLink" (
    "id" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BarcodeLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecentSearch_deviceId_createdAt_idx" ON "RecentSearch"("deviceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RecentSearch_deviceId_query_key" ON "RecentSearch"("deviceId", "query");

-- CreateIndex
CREATE UNIQUE INDEX "BarcodeLink_barcode_key" ON "BarcodeLink"("barcode");

-- CreateIndex
CREATE INDEX "BarcodeLink_productId_idx" ON "BarcodeLink"("productId");

