const { chromium } = require("@playwright/test");
const { PrismaClient } = require("../apps/api/node_modules/@prisma/client");
const { randomUUID } = require("node:crypto");
const assert = require("node:assert/strict");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const login = "qa_" + randomUUID().slice(0, 12),
  password = randomUUID(),
  next = randomUUID();
async function run() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 700 },
    });
    page.setDefaultTimeout(10000);
    await page.goto("http://localhost:5173/#/parametres");
    const cloud = page.locator(".cloud");
    const click = (text) =>
      cloud.getByRole("button", { name: text, exact: true }).click();
    const fill = (name, value) =>
      cloud.locator('input[name="' + name + '"]').fill(value);
    await click("Créer un compte");
    await fill("login", login);
    await fill("password", password);
    await click("Créer mon compte");
    await cloud.getByText("Envoyer ma partie").waitFor();
    await click("Code de secours");
    await fill("access-password", password);
    await click("Générer le code");
    const code = await cloud
      .getByLabel("Code de secours à conserver")
      .inputValue();
    assert.match(code, /^[a-f0-9]{48}$/);
    await click("Fermer");
    await click("Déconnexion");
    await click("Mot de passe oublié");
    await fill("access-login", login);
    await fill("access-code", code);
    await fill("access-password", next);
    await click("Réinitialiser le mot de passe");
    await cloud.getByText(/Mot de passe réinitialisé/).waitFor();
    await fill("login", login);
    await fill("password", next);
    await click("Se connecter");
    await cloud.getByText("Envoyer ma partie").waitFor();
    const before = await page.evaluate(() =>
      localStorage.getItem("jc.progress.v1"),
    );
    await click("Supprimer le compte");
    await fill("access-password", next);
    await cloud.getByRole("checkbox").check();
    await click("Supprimer définitivement");
    await cloud.getByText(/Compte et copie distante supprimés/).waitFor();
    assert.equal(
      await page.evaluate(() => localStorage.getItem("jc.progress.v1")),
      before,
    );
    assert.equal(await db.account.findUnique({ where: { login } }), null);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320,
    );
    console.log(
      "Browser recovery and account deletion passed; local save unchanged",
    );
  } finally {
    await browser.close();
    await db.account.deleteMany({ where: { login } });
    await db.$disconnect();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
