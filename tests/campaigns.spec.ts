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

test("complete all four Night Signal missions without altering Operation Caesar", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#/qg");
  await page
    .getByLabel("Campagne", { exact: true })
    .selectOption("signal-de-nuit");
  await page.getByRole("button", { name: "Commencer", exact: true }).click();
  const answers = [
    "LE POSTE DU PORT NE REPOND PLUS",
    "UNE LUMIERE INDIQUE LE PASSAGE",
    "LE RELAIS EMET SOUS LE NOM DE VEILLE",
    "LA STATION EST SECURISEE ATTENDEZ NOS ORDRES",
  ];
  for (const [index, answer] of answers.entries()) {
    if (index === 2) {
      await page.getByLabel("Décalage déduit").fill("7");
      await page.getByRole("button", { name: "Vérifier la clé" }).click();
    }
    await page.locator("#answer").fill(answer);
    await page
      .getByRole("button", { name: "Transmettre", exact: true })
      .click();
    await expect(
      page.getByRole("region", { name: "Mission accomplie" }),
    ).toBeVisible();
    if (index < 3)
      await page.getByRole("button", { name: "Mission suivante" }).click();
  }
  const progress = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("jc.progress.v1")!),
  );
  expect(
    Object.values(progress.campaigns["signal-de-nuit"].missions).filter(
      (m: any) => m.completedAt,
    ),
  ).toHaveLength(4);
  expect(progress.campaigns["operation-cesar"]).toBeUndefined();
});
