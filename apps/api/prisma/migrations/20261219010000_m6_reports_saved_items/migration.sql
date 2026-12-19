-- M6: patient reports and saved items (D6 / D7)
CREATE TYPE "ReportReason" AS ENUM ('NOT_THERE', 'WRONG_ITEM', 'CLOSED');

CREATE TABLE "Report" (
  "id" TEXT NOT NULL,
  "stockRecordId" TEXT NOT NULL,
  "pharmacyId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "deviceId" TEXT NOT NULL,
  "reason" "ReportReason" NOT NULL,
  "note" VARCHAR(200),
  "dayKey" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "needsCheck" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Report_stockRecordId_deviceId_dayKey_key" ON "Report"("stockRecordId", "deviceId", "dayKey");
CREATE INDEX "Report_pharmacyId_active_createdAt_idx" ON "Report"("pharmacyId", "active", "createdAt");
CREATE INDEX "Report_productId_createdAt_idx" ON "Report"("productId", "createdAt");
ALTER TABLE "Report" ADD CONSTRAINT "Report_pharmacyId_fkey" FOREIGN KEY ("pharmacyId") REFERENCES "Pharmacy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SavedMedicine" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SavedMedicine_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SavedMedicine_userId_productId_key" ON "SavedMedicine"("userId", "productId");
CREATE INDEX "SavedMedicine_userId_createdAt_idx" ON "SavedMedicine"("userId", "createdAt");
ALTER TABLE "SavedMedicine" ADD CONSTRAINT "SavedMedicine_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SavedPharmacy" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "pharmacyId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SavedPharmacy_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SavedPharmacy_userId_pharmacyId_key" ON "SavedPharmacy"("userId", "pharmacyId");
CREATE INDEX "SavedPharmacy_userId_createdAt_idx" ON "SavedPharmacy"("userId", "createdAt");
ALTER TABLE "SavedPharmacy" ADD CONSTRAINT "SavedPharmacy_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedPharmacy" ADD CONSTRAINT "SavedPharmacy_pharmacyId_fkey" FOREIGN KEY ("pharmacyId") REFERENCES "Pharmacy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
