import 'dotenv/config';
import { prisma } from '../src/db/prisma';
import { seedDatabase } from '../src/db/seedService';

async function main() {
  const result = await seedDatabase();
  console.log(`[ShadowGuard Seed] ${result.summary}`);
}

main()
  .catch((err) => {
    console.error('[ShadowGuard Seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
