const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: 'admin@solvex.com' },
  });

  if (existingAdmin) {
    console.log('Admin already exists.');
    return;
  }

  const passwordHash = await bcrypt.hash('admin123', 12);

  const company = await prisma.company.create({
    data: {
      name: 'Solvex Demo',
      plan: 'GROWTH',
      status: 'ATIVO',
      iaEnabled: true,
    },
  });

  await prisma.user.create({
    data: {
      companyId: company.id,
      email: 'admin@solvex.com',
      name: 'Admin Solvex',
      passwordHash,
      role: 'SUPER_ADMIN',
      firstAccess: false,
    },
  });

  console.log('Admin Solvex (admin@solvex.com) created with success!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
