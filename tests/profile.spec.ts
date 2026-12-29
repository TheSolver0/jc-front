import { test, expect } from "@playwright/test";

test("le QG garde le profil enregistré et le prologue reprend son avatar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#/qg");
  const edit = page.getByText("Modifier le profil");
  const card = page.getByRole("region", { name: "Identité d’agent" });
  const getAgent = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("jc.progress.v1")!).agent,
    );
  await expect(edit).toBeVisible();
  const original = await getAgent();
  await edit.click();
  await page.getByRole("radio", { name: "Corbeau" }).check();
  await page.getByText("Annuler", { exact: true }).click();
  expect(await getAgent()).toEqual(original);
  await edit.click();
  await page.getByRole("radio", { name: "Renard" }).check();
  await page.getByLabel("Indicatif", { exact: true }).fill("  brume  ");
  await page.getByText("Enregistrer", { exact: true }).click();
  await page.reload();
  await expect(card.getByRole("heading")).toHaveText("BRUME");
  expect(await getAgent()).toEqual({
    ...original,
    avatar: "fox",
    codename: "BRUME",
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.goto("/#/intro");
  await expect(page.locator(".paper-ticket")).toContainText("BRUME", {
    timeout: 10000,
  });
  await expect(
    page.locator(".paper-ticket").getByRole("img", { name: "Renard" }),
  ).toBeVisible();
});
