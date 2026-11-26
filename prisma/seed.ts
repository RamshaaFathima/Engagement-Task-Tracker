import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.SEED_SUPERADMIN_USERNAME ?? "superadmin";
  const password = process.env.SEED_SUPERADMIN_PASSWORD;

  if (!password) {
    throw new Error("SEED_SUPERADMIN_PASSWORD environment variable is required");
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(`Superadmin '${username}' already exists — skipping.`);
    return;
  }

  const hash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      full_name: "Ramsha Fathima",
      username: username.toLowerCase(),
      password_hash: hash,
      role: "SUPERADMIN",
      is_active: true,
      must_change_password: false,
    },
  });

  console.log(`✅ Superadmin created: ${user.username} (id: ${user.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
