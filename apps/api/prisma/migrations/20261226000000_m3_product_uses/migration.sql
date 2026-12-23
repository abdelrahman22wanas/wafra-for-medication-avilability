-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "uses" TEXT[] DEFAULT ARRAY[]::TEXT[];
