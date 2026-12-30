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
    async function connect(index, width) {
      const page = await browser.newPage({ viewport: { width, height: 760 } });
      page.setDefaultTimeout(15000);
      await page.goto("http://localhost:5173/#/parametres");
      const account = page.locator(".cloud");
      await account.getByText("Créer un compte", { exact: true }).click();
      await account.locator("[name=login]").fill(logins[index]);
      await account.locator("[name=password]").fill(password);
      await account.getByText("Créer mon compte", { exact: true }).click();
      await account.getByText("Envoyer ma partie").waitFor();
      await page.goto("http://localhost:5173/#/contacts");
      await page.getByLabel("Mon code de contact").waitFor();
      return page;
    }
    const a = await connect(0, 1280),
      b = await connect(1, 390);
    const code = await b.getByLabel("Mon code de contact").inputValue();
    await a.getByLabel("Code d’un agent").fill(code);
    await a.getByRole("button", { name: "Envoyer la demande" }).click();
    await b.getByRole("button", { name: "Accepter", exact: true }).click();
    await a.getByRole("button", { name: "Retirer" }).waitFor();
    await a.goto("http://localhost:5173/#/salons");
    await a.getByRole("button", { name: "Créer un salon" }).click();
    await a.getByLabel("Invitation", { exact: true }).waitFor();
    await a.goto("http://localhost:5173/#/contacts");
    await a.getByRole("button", { name: "Inviter au salon" }).click();
    await b.getByRole("button", { name: "Rejoindre le salon" }).click();
    await b.getByText("2 / 4 agents", { exact: false }).waitFor();
    assert.equal(
      await b.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    console.log(
      "Two browsers: contact consent, notification and joining a friend's private room OK",
    );
  } finally {
    await browser.close();
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
