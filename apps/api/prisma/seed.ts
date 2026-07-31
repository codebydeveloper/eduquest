import { PrismaClient } from '@prisma/client';

// Temporary: seed.ts ke andar hi level definitions daal do
// Baad mein @eduquest/shared se import kar lena
const DEFAULT_LEVEL_DEFINITIONS = [
  { level: 1, xpRequired: 0, title: 'Rookie', tier: 'BRONZE' },
  { level: 2, xpRequired: 100, title: 'Explorer', tier: 'BRONZE' },
  { level: 3, xpRequired: 250, title: 'Achiever', tier: 'SILVER' },
  { level: 4, xpRequired: 450, title: 'Scholar', tier: 'GOLD' },
  { level: 5, xpRequired: 700, title: 'Mastermind', tier: 'PLATINUM' },
] as const;

const prisma = new PrismaClient();

async function main() {
  const institute = await prisma.institute.upsert({
    where: { subdomain: 'pilot' },
    update: {},
    create: {
      name: 'Pilot Coaching Institute',
      subdomain: 'pilot',
      city: 'Delhi',
    },
  });

  console.log('Pilot Institute ID (copy this to NEXT_PUBLIC_PILOT_INSTITUTE_ID):');
  console.log(institute.id);

  for (const level of DEFAULT_LEVEL_DEFINITIONS) {
    await prisma.levelDefinition.upsert({
      where: { level: level.level },
      update: {},
      create: level,
    });
  }

  console.log('Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });