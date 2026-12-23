-- CreateTable
CREATE TABLE "AdminLoginTry" (
    "email" TEXT NOT NULL,
    "tries" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminLoginTry_pkey" PRIMARY KEY ("email")
);
