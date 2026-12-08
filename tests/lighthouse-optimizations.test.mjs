import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

test("HomePage does not fetch suggestions or render Selected For You", () => {
  const src = fs.readFileSync(path.join(root, "src/pages/HomePage.jsx"), "utf8");
  assert.equal(src.includes("/suggestions"), false);
  assert.equal(src.includes("Selected For You"), false);
  assert.equal(src.includes("recommended"), false);
});
