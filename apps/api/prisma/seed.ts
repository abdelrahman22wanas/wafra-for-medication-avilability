/**
 * Seed data for D1 and D2 (owner M1), D3 (owner M3) and D5 (owner M5). Safe to run again: everything is upserted by fixed id.
 * Run: pnpm --filter api db:seed
 *
 * Dev accounts (also usable with the `x-dev-user` header when DEV_AUTH=true):
 *   admin       id seed-admin           email admin@wafra.local  password: ADMIN_SEED_PASSWORD or "wafra-admin-dev"
 *   patients    id seed-patient-1..3    phone +20 100 000 000 1..3
 *   pharmacists id seed-pharmacist-01..15, phone +20 110 000 00 01..15, one pharmacy each
 * Sign in as any phone with the dev code shown on the verify screen (SMS_MODE=dev).
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PharmacyStatus } from '../src/generated/prisma/enums.js';
import { COMMON_MEDICINES } from '../src/modules/catalogue/common-medicines.js';
import { hashPassword } from '../src/modules/account/password.js';
import { importMedicines } from './import-medicines.js';
import { importPharmacies } from './import-pharmacies.js';

const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// Coordinates are real places in and around El Alamein, Matrouh.
const PHARMACIES: [name: string, district: string, address: string, lat: number, lng: number, status: PharmacyStatus][] = [
  ['El Shifa Pharmacy', 'Marina 5', 'Building 12, Marina 5 gate road', 30.8262, 29.0071, 'APPROVED'],
  ['Al Nour Pharmacy', 'City center', 'Main street, near El Alamein bus station', 30.8231, 28.9536, 'APPROVED'],
  ['Sahel Pharmacy', 'Ghazala Bay', 'Ghazala Bay road, service area', 30.8854, 28.8612, 'APPROVED'],
  ['Marina Gate Pharmacy', 'Marina 7', 'Marina 7 shopping strip', 30.8198, 29.0517, 'SUSPENDED'],
  ['City Center Pharmacy', 'New Alamein', 'Downtown towers, block C', 30.8395, 28.9881, 'APPROVED'],
  ['El Alamein Hospital Pharmacy', 'City center', 'El Alamein general hospital, ground floor', 30.8277, 28.9449, 'APPROVED'],
  ['Green Cross', 'Al Hamam road', 'Alexandria–Matrouh road, km 105', 30.8306, 29.0912, 'PENDING'],
  ['Sidi Abdel Rahman Pharmacy', 'Sidi Abdel Rahman', 'Village center, near the mosque', 30.9721, 28.7395, 'APPROVED'],
  ['Al Rahma Pharmacy', 'City center', 'Port Said street 4', 30.8218, 28.9591, 'APPROVED'],
  ['Sea View Pharmacy', 'Marina 2', 'Marina 2 main gate', 30.8340, 29.0280, 'APPROVED'],
  ['Al Salam Pharmacy', 'New Alamein', 'University district, building 3', 30.8461, 28.9712, 'APPROVED'],
  ['Mediterranean Pharmacy', 'New Alamein', 'Latin quarter, Ras El Hekma road', 30.8512, 28.9603, 'APPROVED'],
  ['Sahel Care', 'Ghazala Bay', 'Ghazala Bay residences, unit 9', 30.8790, 28.8755, 'PENDING'],
  ['Tiba Pharmacy', 'Al Dabaa road', 'El Alamein–Dabaa road, km 3', 30.8110, 28.9120, 'APPROVED'],
  ['Al Hayat Pharmacy', 'Marina 4', 'Marina 4 market', 30.8285, 29.0189, 'APPROVED'],
];

function fakeLicensePdf(name: string, license: string): Uint8Array<ArrayBuffer> {
  const text = `Ministry of Health - Pharmacy license ${license} - ${name} (demo document)`;
  const stream = `BT /F1 12 Tf 40 760 Td (${text}) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length ${stream.length}>>stream
${stream}
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;
  return new TextEncoder().encode(pdf);
}

async function main() {
  const admin = await db.admin.upsert({
    where: { id: 'seed-admin' },
    create: {
      id: 'seed-admin',
      email: 'admin@wafra.local',
      name: 'Wafra admin',
      passwordHash: await hashPassword(process.env.ADMIN_SEED_PASSWORD || 'wafra-admin-dev'),
    },
    update: {},
  });

  for (let i = 1; i <= 3; i++) {
    await db.user.upsert({
      where: { id: `seed-patient-${i}` },
      create: { id: `seed-patient-${i}`, phone: `+20100000000${i}`, name: ['Mona Adel', 'Omar Hassan', 'Salma Nabil'][i - 1], username: `patient${i}`, role: 'PATIENT', language: i === 2 ? 'en' : 'ar' },
      update: {},
    });
  }

  for (const [i, [name, district, address, latitude, longitude, status]] of PHARMACIES.entries()) {
    const n = String(i + 1).padStart(2, '0');
    const ownerId = `seed-pharmacist-${n}`;
    const licenseNumber = `PH-ALM-00${n}`;
    await db.user.upsert({
      where: { id: ownerId },
      create: { id: ownerId, phone: `+2011000000${n}`, name: `${name} owner`, username: `pharmacist${n}`, role: 'PHARMACIST' },
      update: {},
    });
    await db.pharmacy.upsert({
      where: { id: `seed-pharmacy-${n}` },
      create: {
        id: `seed-pharmacy-${n}`,
        ownerId,
        name,
        licenseNumber,
        phone: `+2046 410 ${n}${n}`,
        address,
        district,
        latitude,
        longitude,
        status,
        licenseFile: fakeLicensePdf(name, licenseNumber),
        licenseFileName: `${licenseNumber}.pdf`,
        licenseFileType: 'application/pdf',
      },
      update: {},
    });
    if (status !== 'PENDING') {
      const decisionId = `seed-decision-${n}`;
      await db.verificationDecision.upsert({
        where: { id: decisionId },
        create: {
          id: decisionId,
          pharmacyId: `seed-pharmacy-${n}`,
          adminId: admin.id,
          decision: status === 'SUSPENDED' ? 'SUSPENDED' : 'APPROVED',
          reason: status === 'SUSPENDED' ? 'Stock not updated for 30 days.' : null,
        },
        update: {},
      });
    }
  }

  const medicines = await importMedicines(db);
  const listed = await importPharmacies(db);
  await replaceSampleMedicines();
  await seedStockAndHours();

  console.log(`Seeded: ${medicines} medicines, 1 admin, 3 patients, 15 pharmacies (12 approved, 2 pending, 1 suspended), ${listed} listed pharmacies.`);
}

/** Older databases hold the two sample medicines, p1 and p2. Point their rows at the real ones. */
async function replaceSampleMedicines() {
  for (const [old, productId] of [['p1', COMMON_MEDICINES[0]], ['p2', COMMON_MEDICINES[1]]]) {
    const change = { where: { productId: old }, data: { productId } };
    if (!(await db.stockRecord.count({ where: { productId: old } }))) continue;
    await db.$transaction([
      db.stockRecord.updateMany(change), db.stockAudit.updateMany(change), db.report.updateMany(change), db.savedMedicine.updateMany(change),
      db.restockAlert.updateMany(change), db.notification.updateMany(change), db.barcodeLink.updateMany(change),
    ]);
  }
}

/** D5 (owner M5). The stock is made up; the medicines are real. */
async function seedStockAndHours() {
  const HOUR = 60 * 60 * 1000;
  const statuses = ['IN_STOCK', 'LOW', 'OUT'] as const;
  const approved = PHARMACIES.flatMap((p, i) => (p[5] === 'APPROVED' ? [String(i + 1).padStart(2, '0')] : []));

  for (const [i, n] of approved.entries()) {
    const pharmacyId = `seed-pharmacy-${n}`;
    for (const [j, productId] of COMMON_MEDICINES.entries()) {
      await db.stockRecord.upsert({
        where: { pharmacyId_productId: { pharmacyId, productId } },
        create: {
          pharmacyId,
          productId,
          status: statuses[(i + j) % 3],
          // Every fourth pharmacy has not confirmed for more than a day.
          confirmedAt: new Date(Date.now() - (i % 4 === 3 ? 30 : i + 1) * HOUR),
          updatedById: `seed-pharmacist-${n}`,
        },
        update: {},
      });
    }
    // Pharmacy 02 is open overnight, 03 has duty hours on Friday, the rest open 09:00 to 23:00.
    for (let weekday = 0; weekday < 7; weekday++) {
      const id = `seed-hours-${n}-${weekday}`;
      const [opensAt, closesAt] = n === '02' ? ['18:00', '06:00'] : ['09:00', '23:00'];
      await db.openingHours.upsert({
        where: { id },
        create: { id, pharmacyId, weekday, opensAt, closesAt, isDuty: n === '03' && weekday === 5 },
        update: {},
      });
    }
  }
}

await main().finally(() => db.$disconnect());
