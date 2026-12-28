import { execSync } from 'child_process';
import path from 'path';
import { prisma } from './prisma';
import { seedDatabase } from './seedService';

/**
 * Ensures the SQLite/PostgreSQL schema is pushed and populated with idempotent seed data.
 * Makes single-service ephemeral deployments (e.g. Render free tier) completely self-healing.
 */
export async function bootstrapDatabase(): Promise<void> {
  try {
    // Quick probe to verify tables exist
    await prisma.user.count();
  } catch {
    console.log('[ShadowGuard Bootstrap] Database tables not initialized. Running prisma db push...');
    const serverRoot = path.resolve(__dirname, '../..');
    execSync('npx prisma db push --skip-generate', {
      cwd: serverRoot,
      stdio: 'inherit',
      env: process.env,
    });
  }

  const seedResult = await seedDatabase();
  console.log(`[ShadowGuard Bootstrap] ${seedResult.summary}`);
}
