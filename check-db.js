const { PrismaClient } = require('./src/generated/prisma');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: "postgresql://postgres:kkUxIWfAxNCl1B4M@db.pbhjbmjhbsjtpbvrqyuo.supabase.co:5432/postgres",
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const roles = await prisma.role.findMany();
  console.log('Roles:', roles);
  const users = await prisma.user.findMany({ take: 5 });
  console.log('Users:', users);
}
main().catch(console.error).finally(() => prisma.$disconnect());
