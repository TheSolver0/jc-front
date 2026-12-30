import { expect, test } from "@playwright/test";
test("change campaign and language while preserving the original progression", async ({
  page,
}) => {
  await page.goto("/#/parametres");
  await page
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("en");
  await page.goto("/");
  await expect(
    page.getByText("Operation Caesar", { exact: true }).last(),
  ).toBeVisible();
  await page
    .getByLabel("Campaign", { exact: true })
    .selectOption("signal-de-nuit");
  await expect(
    page.getByRole("heading", { name: "Night Signal" }),
  ).toBeVisible();
  await page.goto("/#/qg");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    page.getByText("Silent relay", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Alba Njo, the watch operator, reports a missing relay on the coast.",
    ),
  ).toBeVisible();
  await page.goto("/#/parametres");
  await page
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("fr");
  await page.goto("/#/qg");
  await expect(
    page.getByText("Le relais muet", { exact: true }).first(),
  ).toBeVisible();
  await page
    .getByLabel("Campagne", { exact: true })
    .selectOption("operation-cesar");
  await expect(
    page.getByText("Première transmission", { exact: true }).first(),
  ).toBeVisible();
});
