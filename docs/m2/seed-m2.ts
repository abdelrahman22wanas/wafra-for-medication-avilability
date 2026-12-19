import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
// M2 seed: one demo recent search so the history list is not empty on day one.
async function main() {
  await prisma.recentSearch.upsert({
    where: { deviceId_query: { deviceId: 'demo-device', query: 'بنادول' } },
    update: {},
    create: { deviceId: 'demo-device', query: 'بنادول' },
  });
}
main().finally(() => prisma.$disconnect());
