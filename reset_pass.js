const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: 'admin@solvex.com' },
  });

  if (!existingAdmin) {
    console.log('Admin not found!');
    return;
  }

  const passwordHash = await bcrypt.hash('admin123', 12);

  await prisma.user.update({
    where: { email: 'admin@solvex.com' },
    data: { passwordHash },
  });

  console.log('Password reset to admin123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
