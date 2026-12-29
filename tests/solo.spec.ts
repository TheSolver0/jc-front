import { test, expect } from "@playwright/test";
test("nouveau profil, pause, reprise, brouillon, victoire et PWA", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByText("Commencer", { exact: true }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  const bar = page.locator("progress");
  const at = await bar.getAttribute("value");
  await page.waitForTimeout(200);
  expect(await bar.getAttribute("value")).toBe(at);
  await page.getByRole("button", { name: "Lire" }).click();
  await page.getByText("Ignorer").click();
  await expect(page.getByText("Commencer directement")).toBeVisible();
  await page.goto("/");
  await page.reload();
  await page.getByText("Commencer", { exact: true }).click();
  await page.getByText("Commencer directement").click();
  const field = page.getByPlaceholder(/Saisissez le message/);
  await field.fill("HE");
  await page.evaluate(() => (location.hash = "/qg"));
  await page.waitForURL("**/#/qg");
  await page.goto("/#/mission/oc-01");
  await expect(field).toHaveValue("HE");
  await field.fill("HELLO");
  await page.getByText("Transmettre", { exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Mission accomplie" }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/Déjà déchiffrée/)).toBeVisible();
  await context.setOffline(false);
});
test("retour V1 et choix du témoin", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "jc.progress.v1",
      JSON.stringify({
        schema: 1,
        agent: {
          codename: "RECRUE-4636",
          enlistedAt: "2026-12-29T20:42:21.803Z",
        },
        campaigns: {},
      }),
    );
    localStorage.setItem(
      "jc.settings.v1",
      JSON.stringify({
        sound: true,
        volume: 0.7,
        motion: "system",
        textSize: "normal",
        introSeen: true,
        tutorialDone: false,
        tutorialDeclined: true,
      }),
    );
  });
  await page.reload();
  await expect(page.getByText("RECRUE-4636")).toBeVisible();
  await page.getByText("Commencer", { exact: true }).click();
  await page.waitForURL("**/mission/oc-01");
  await page.goto("/#/parametres");
  await page.getByLabel("Version du prologue").selectOption("classic");
  await page.getByText("Revoir", { exact: true }).click();
  await expect(page.locator(".cine__skip")).toBeVisible();
});
for (const [width, height] of [
  [320, 568],
  [667, 375],
  [390, 844],
]) {
  test("formats " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const hash of [
      "intro",
      "qg",
      "entrainement",
      "parametres",
      "mission/oc-01",
    ]) {
      await page.goto("/#/" + hash);
      await page.waitForTimeout(400);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      if (hash === "intro")
        await expect(page.getByText("Ignorer")).toBeInViewport();
    }
  });
}
