import { expect, test } from "@playwright/test";
test("export puis import sur un autre appareil et retour arrière", async ({
  browser,
  page,
}) => {
  await page.goto("/#/parametres");
  const original = await page.evaluate(() =>
    localStorage.getItem("jc.progress.v1"),
  );
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByText("Exporter", { exact: true }).click(),
  ]);
  const other = await browser.newPage({
    viewport: { width: 320, height: 568 },
  });
  await other.goto("/#/parametres");
  const read = () =>
    other.evaluate(() => localStorage.getItem("jc.progress.v1"));
  const before = await read();
  const file = other.getByLabel("Fichier de progression");
  await file.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"schema":3}'),
  });
  await expect(other.getByText(/Fichier illisible/)).toBeVisible();
  expect(await read()).toBe(before);
  await file.setInputFiles(await download.path());
  await expect(other.getByText("Comparer avant de remplacer")).toBeVisible();
  expect(await read()).toBe(before);
  await other.getByText("Annuler", { exact: true }).click();
  expect(await read()).toBe(before);
  await file.setInputFiles(await download.path());
  await other.getByText("Remplacer ma partie").click();
  await other.reload();
  expect(await read()).toBe(original);
  await other.getByText("Partie précédente", { exact: true }).click();
  await other.getByText("Remplacer ma partie").click();
  expect(await read()).toBe(before);
  expect(await other.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await other.close();
});
