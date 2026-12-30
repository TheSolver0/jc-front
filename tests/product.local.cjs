const { chromium } = require("@playwright/test"),
  { randomUUID } = require("node:crypto"),
  assert = require("node:assert/strict");
const { PrismaClient } = require("../apps/api/node_modules/@prisma/client");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const logins = Array.from(
    { length: 2 },
    () => "qa_" + randomUUID().slice(0, 12),
  ),
  password = randomUUID();
async function run() {
  const browser = await chromium.launch();
  try {
    const [adminLogin, playerLogin] = logins;
    for (const login of logins) {
      const res = await fetch("http://localhost:3100/api/v1/account/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      assert.equal(res.status, 201);
    }
    await db.account.update({
      where: { login: adminLogin },
      data: { role: "ADMIN", displayName: "QA ADMIN" },
    });
    const player = await browser.newPage({
      viewport: { width: 390, height: 760 },
    });
    player.setDefaultTimeout(12000);
    await player.goto("http://localhost:5173/#/parametres");
    const account = player.locator(".cloud");
    await account.locator("[name=login]").fill(playerLogin);
    await account.locator("[name=password]").fill(password);
    await account.getByText("Se connecter", { exact: true }).click();
    await player.getByLabel("Participer aux statistiques du jeu").click();
    await player.locator(".analytics-preference input:checked").waitFor();
    await player.goto("http://localhost:5173/#/boutique");
    await player
      .getByRole("button", { name: "Créer une commande test" })
      .click();
    await player
      .getByRole("button", { name: "Simuler un paiement approuvé" })
      .click();
    await player.getByText("Insigne débloqué").waitFor();
    await player.goto("http://localhost:5173/#/palmares");
    await player.getByText("Insigne des archives").waitFor();
    await player
      .locator(".records__medal.unlocked")
      .filter({ hasText: "Insigne des archives" })
      .waitFor();
    assert.equal(
      await player.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    const admin = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    admin.setDefaultTimeout(12000);
    await admin.goto("http://localhost:5174");
    await admin.locator("[name=login]").fill(adminLogin);
    await admin.locator("[name=password]").fill(password);
    await admin.getByRole("button", { name: "Se connecter" }).click();
    await admin
      .getByRole("heading", { name: "Activité opérationnelle" })
      .waitFor();
    const code = (
      await db.account.findUnique({ where: { login: playerLogin } })
    ).publicCode;
    await admin
      .getByRole("textbox", { name: "Recherche de compte" })
      .fill(code);
    await admin.getByRole("button", { name: "Rechercher" }).click();
    const row = admin.getByRole("row").filter({ hasText: code });
    await row.getByRole("button", { name: "Suspendre", exact: true }).click();
    await admin.getByRole("button", { name: "Confirmer", exact: true }).click();
    await row.getByRole("button", { name: "Réactiver", exact: true }).waitFor();
    if (process.env.JC_TEST_SCREENSHOT)
      await admin.screenshot({ path: process.env.JC_TEST_SCREENSHOT });
    await row.getByRole("button", { name: "Réactiver", exact: true }).click();
    await admin.getByRole("button", { name: "Confirmer", exact: true }).click();
    await row.getByRole("button", { name: "Suspendre", exact: true }).waitFor();
    console.log(
      "Browser: analytics choice, sandbox entitlement, admin dashboard and moderation OK",
    );
  } finally {
    await browser.close();
    const accounts = await db.account.findMany({
      where: { login: { in: logins } },
      select: { publicCode: true },
    });
    await db.auditEntry.deleteMany({
      where: { targetCode: { in: accounts.map((a) => a.publicCode) } },
    });
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
