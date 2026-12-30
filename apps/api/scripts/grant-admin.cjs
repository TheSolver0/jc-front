require("dotenv/config");
const { PrismaClient } = require("@prisma/client");
const login = process.argv[2]?.toLowerCase();
if (!login || !/^[a-z0-9_-]{3,32}$/.test(login) || !process.env.DATABASE_URL) {
  console.error(
    "Usage: définir DATABASE_URL de la base autorisée puis node scripts/grant-admin.cjs <identifiant existant>",
  );
  process.exit(1);
}
const db = new PrismaClient();
async function run() {
  const result = await db.account.updateMany({
    where: { login, suspendedAt: null },
    data: { role: "ADMIN" },
  });
  if (result.count !== 1) throw Error("Compte actif introuvable");
  await db.session.deleteMany({ where: { login } });
  console.log("Rôle administrateur attribué. Reconnexion requise.");
}
run()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
