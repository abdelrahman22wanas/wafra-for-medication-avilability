/** Loads only the official pharmacy list, without the seed's test accounts. Run: pnpm --filter api db:pharmacies */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { importPharmacies } from './import-pharmacies.js';

const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
console.log(`Pharmacies loaded: ${await importPharmacies(db).finally(() => db.$disconnect())}.`);
