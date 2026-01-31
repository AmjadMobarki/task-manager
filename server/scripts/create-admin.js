import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@taskmanager.local';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123456';
  const name = process.env.ADMIN_NAME || 'AmjadMobarki';

  try {
    // Check if admin already exists
    const existing = await prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      console.log(`Admin user already exists: ${email}`);
      if (existing.role !== 'SUPER_ADMIN') {
        // Upgrade to super admin
        await prisma.user.update({
          where: { email },
          data: { role: 'SUPER_ADMIN' }
        });
        console.log('Upgraded existing user to SUPER_ADMIN');
      }
      return;
    }

    // Create admin user
    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: 'SUPER_ADMIN',
        isActive: true
      }
    });

    console.log('Admin user created successfully:');
    console.log(`  Email: ${admin.email}`);
    console.log(`  Name: ${admin.name}`);
    console.log(`  Role: ${admin.role}`);
    console.log('');
    console.log('IMPORTANT: Change the password after first login!');

  } catch (error) {
    console.error('Failed to create admin:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
