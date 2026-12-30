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
      const page = await browser.newPage({ viewport: { width, height: 760 } });
      page.setDefaultTimeout(15000);
      page.on("pageerror", (e) => console.log(e.message));
      await page.goto("http://localhost:5173/#/parametres");
      const account = page.locator(".cloud");
      await account.getByText("Créer un compte", { exact: true }).click();
      await account.locator("[name=login]").fill(logins[index]);
      await account.locator("[name=password]").fill(password);
      await account.getByText("Créer mon compte", { exact: true }).click();
      await account.getByText("Envoyer ma partie").waitFor();
      await page.goto("http://localhost:5173/#/salons");
      await page.getByRole("button", { name: "Créer un salon" }).waitFor();
      return page;
    }
    const host = await connect(0, 1280),
      guest = await connect(1, 390),
      original = await guest.evaluate(() =>
        localStorage.getItem("jc.progress.v1"),
      );
    await host.getByRole("button", { name: "Créer un salon" }).click();
    const code = await host
      .getByLabel("Invitation", { exact: true })
      .inputValue();
    await guest.getByLabel("Code d’invitation").fill(code);
    await guest.getByRole("button", { name: "Rejoindre", exact: true }).click();
    for (const p of [host, guest])
      await p.getByRole("button", { name: "Je suis prêt" }).click();
    await host.getByRole("button", { name: "Lancer la manche" }).click();
    for (const p of [host, guest]) await p.locator(".match__cipher").waitFor();
    if (process.env.JC_TEST_SCREENSHOT)
      await host.screenshot({ path: process.env.JC_TEST_SCREENSHOT });
    for (const p of [host, guest])
      for (let i = 0; i < 5; i++) {
        await p.locator(".match__questions button").nth(i).click();
        const key = Number(
          (await p.getByText("Clé de César").innerText()).match(/\d+$/)[0],
        );
        const ciphertext = await p.locator(".match__cipher").innerText();
        const answer = ciphertext.replace(/[A-Z]/g, (c) =>
          String.fromCharCode(65 + ((c.charCodeAt(0) - 65 - key + 26) % 26)),
        );
        await p.getByLabel("Message en clair").fill(answer);
        await p
          .getByRole("button", { name: "Transmettre", exact: true })
          .click();
        if (i < 4 || p === host)
          await p
            .getByText("Transmission déchiffrée", { exact: false })
            .waitFor();
      }
    await host.getByText("Résultat de la manche").waitFor();
    await guest.getByText("Résultat de la manche").waitFor();
    assert.equal(
      await guest.evaluate(() => localStorage.getItem("jc.progress.v1")),
      original,
    );
    assert.equal(
      await guest.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await guest
      .getByRole("button", { name: "Classement et décorations" })
      .click();
    await guest.getByText("500", { exact: true }).first().waitFor();
    console.log(
      "Two browsers completed the same five-question match and displayed the recorded result.",
    );
  } finally {
    await browser.close();
    const ids = (
      await db.matchPlayer.findMany({
        where: { login: { in: logins } },
        select: { matchId: true },
      })
    ).map((p) => p.matchId);
    await db.match.deleteMany({ where: { id: { in: ids } } });
    await db.account.deleteMany({ where: { login: { in: logins } } });
    await db.$disconnect();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
