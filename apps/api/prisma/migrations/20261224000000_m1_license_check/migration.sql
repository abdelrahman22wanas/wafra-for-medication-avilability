-- DropIndex
DROP INDEX "Pharmacy_licenseNumber_key";

-- CreateIndex
CREATE INDEX "Pharmacy_licenseNumber_idx" ON "Pharmacy"("licenseNumber");
