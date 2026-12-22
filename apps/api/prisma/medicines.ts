/** Loads only the medicines, without the seed's test accounts. Run: pnpm --filter api db:medicines */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { importMedicines } from './import-medicines.js';

const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
console.log(`Medicines loaded: ${await importMedicines(db).finally(() => db.$disconnect())}.`);
