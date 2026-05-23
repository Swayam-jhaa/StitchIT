import { config } from "dotenv";
import { resolve } from "path";
import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

// Next.js standard Clerk client
import { createClerkClient } from "@clerk/backend";

// Load environment variables
config({ path: resolve(__dirname, "../.env.local") });
config({ path: resolve(__dirname, "../.env") });

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
  publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
});

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error("Usage: npx tsx scripts/create-admin.ts <email> <password>");
    process.exit(1);
  }

  console.log(`🚀 Creating admin user for: ${email}`);

  try {
    // 1. Ensure the super_admin role exists in our database
    let adminRole = await prisma.role.findFirst({
      where: { slug: "super_admin" },
    });

    if (!adminRole) {
      console.log("⚠️ 'super_admin' role not found. Creating it...");
      adminRole = await prisma.role.create({
        data: {
          slug: "super_admin",
          name: "Super Admin",
          description: "Platform Administrator",
        },
      });
    }

    // 2. Create the user in Clerk
    console.log("👤 Creating user in Clerk...");
    
    // Check if user already exists in Clerk by email
    const existingClerkUsers = await clerkClient.users.getUserList({
      emailAddress: [email],
    });

    let clerkId: string;

    if (existingClerkUsers.data.length > 0) {
      console.log("ℹ️ User already exists in Clerk. We will just update their password.");
      const clerkUser = existingClerkUsers.data[0];
      await clerkClient.users.updateUser(clerkUser.id, {
        password: password,
      });
      clerkId = clerkUser.id;
    } else {
      const newClerkUser = await clerkClient.users.createUser({
        emailAddress: [email],
        password: password,
        firstName: "Super",
        lastName: "Admin",
      });
      clerkId = newClerkUser.id;
    }

    // 3. Create or update the user in our Database
    console.log("💾 Linking and promoting user in Database...");
    
    await prisma.user.upsert({
      where: { clerkId: clerkId },
      update: {
        roleId: adminRole.id,
        status: "active",
      },
      create: {
        clerkId: clerkId,
        roleId: adminRole.id,
        email: email,
        fullName: "Super Admin",
        status: "active",
      },
    });

    console.log(`✅ Success! The account has been created and promoted to super_admin.`);
    console.log(`👉 You can now log in at /login with:`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);

  } catch (error: any) {
    console.error("❌ Failed to create admin:", error.errors ? error.errors : error.message);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main();
