import { expect, it } from "vitest";
import { config } from "./config";
it("refuse les paramètres dangereux", () => {
  expect(() => config({ PORT: "0" })).toThrow();
  expect(() => config({ NODE_ENV: "production" })).toThrow();
  expect(() => config({ DATABASE_URL: "file:///db" })).toThrow();
  expect(config({}).port).toBe(3100);
});
