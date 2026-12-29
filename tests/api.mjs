import assert from "node:assert/strict";
const base = process.env.JC_TEST_API || "http://localhost:3100/api";
for (const [path, expected] of [
  ["/v1/health", 200],
  ["/v1/ready", 200],
  ["/v1/campaigns/operation-cesar", 200],
  ["/v1/campaigns/absent", 404],
  ["/v1/campaigns/INVALID", 400],
  ["/docs-json", 200],
]) {
  const res = await fetch(base + path);
  assert.equal(res.status, expected, path);
  const json = await res.json();
  if (path.endsWith("cesar"))
    assert.deepEqual(json, {
      id: "operation-cesar",
      title: "Opération César",
      missionCount: 15,
    });
  if (path.endsWith("json")) assert.ok(json.paths["/api/v1/campaigns/{id}"]);
  console.log(path, res.status);
}
