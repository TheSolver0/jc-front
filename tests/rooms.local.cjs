const { chromium } = require("@playwright/test");
const { PrismaClient } = require("../apps/api/node_modules/@prisma/client");
const { randomUUID } = require("node:crypto");
const assert = require("node:assert/strict");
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
      const page = await browser.newPage({ viewport: { width, height: 740 } });
      page.setDefaultTimeout(12000);
      page.on("pageerror", (error) => console.log(error.message));
      await page.goto("http://localhost:5173/#/parametres");
      const panel = page.locator(".cloud");
      await panel.getByText("Créer un compte", { exact: true }).click();
      await panel.locator("[name=login]").fill(logins[index]);
      await panel.locator("[name=password]").fill(password);
      await panel.getByText("Créer mon compte", { exact: true }).click();
      await panel.getByText("Envoyer ma partie").waitFor();
      await page.goto("http://localhost:5173/#/salons");
      await page.getByRole("button", { name: "Créer un salon" }).waitFor();
      return page;
    }
    const host = await connect(0, 1280),
      guest = await connect(1, 320);
    const original = await guest.evaluate(() =>
      localStorage.getItem("jc.progress.v1"),
    );
    await host.getByRole("button", { name: "Créer un salon" }).click();
    const code = await host
      .getByLabel("Invitation", { exact: true })
      .inputValue();
    await guest.getByLabel("Code d’invitation").fill(code);
    await guest.getByRole("button", { name: "Rejoindre", exact: true }).click();
    await host.getByText("2 / 4 agents", { exact: false }).waitFor();
    await guest.getByRole("button", { name: "Je suis prêt" }).click();
    await host.getByText("1 agent prêt", { exact: false }).waitFor();
    if (process.env.JC_ROOM_SCREENSHOT) {
      await host.screenshot({ path: process.env.JC_ROOM_SCREENSHOT });
    }
    assert.equal(
      await guest.evaluate(() => document.documentElement.scrollWidth),
      320,
    );
    await guest.goto("http://localhost:5173/#/qg");
    await host
      .getByText("Hors ligne", { exact: true })
      .waitFor({ timeout: 22000 });
    await guest.goto("http://localhost:5173/#/salons");
    await guest.getByRole("button", { name: "Je suis prêt" }).waitFor();
    await host.getByRole("button", { name: "Fermer le salon" }).click();
    await host.getByRole("button", { name: "Confirmer", exact: true }).click();
    await guest.getByRole("button", { name: "Créer un salon" }).waitFor();
    assert.equal(
      await guest.evaluate(() => localStorage.getItem("jc.progress.v1")),
      original,
    );
    console.log(
      "Two browser rooms: create, join, ready, disconnect presence, return, host closure, local save OK",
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
