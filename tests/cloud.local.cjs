const { chromium } = require("@playwright/test");
const { PrismaClient } = require("../apps/api/node_modules/@prisma/client");
const { randomUUID } = require("node:crypto");
const assert = require("node:assert/strict");
const db = new PrismaClient({
  datasourceUrl: "postgresql://jc:jc_dev@127.0.0.1:55432/jc",
});
const login = "test_" + randomUUID().slice(0, 10),
  password = randomUUID();
async function run() {
  const browser = await chromium.launch();
  try {
    async function connect(create, width) {
      const p = await browser.newPage({ viewport: { width, height: 740 } });
      p.setDefaultTimeout(9000);
      p.on("pageerror", (e) => console.log(e.message));
      await p.goto("http://localhost:5173/#/parametres");
      const panel = p.locator(".cloud");
      if (create) await panel.getByText("Créer un compte").click();
      await panel.locator("[name=login]").fill(login);
      await panel.locator("[name=password]").fill(password);
      await panel
        .getByText(create ? "Créer mon compte" : "Se connecter", {
          exact: true,
        })
        .click();
      await panel.getByText("Envoyer ma partie").waitFor();
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      return p;
    }
    const a = await connect(true, 1280);
    const b = await connect(false, 320);
    const click = (p, text) =>
      p.locator(".cloud").getByText(text, { exact: true }).click();
    const read = (p) =>
      p.evaluate(() => localStorage.getItem("jc.progress.v1"));
    const original = await read(a),
      other = await read(b);
    assert.notEqual(original, other);
    for (const p of [a, b]) {
      await click(p, "Envoyer ma partie");
      await click(p, "Confirmer l’envoi");
      await p
        .locator(".cloud [role=status]")
        .getByText(p === a ? /enregistrée/ : /a changé/)
        .waitFor();
    }
    assert.equal(await read(b), other);
    await click(b, "Actualiser");
    await click(b, "Restaurer du serveur");
    await click(b, "Confirmer la restauration");
    await b.getByText(/Partie restaurée/).waitFor();
    assert.equal(await read(b), original);
    await click(b, "Déconnexion");
    await b.getByText("Se connecter", { exact: true }).waitFor();
    assert.equal(await read(b), original);
    console.log("Register, login, transfer, conflict, restore and logout OK");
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
