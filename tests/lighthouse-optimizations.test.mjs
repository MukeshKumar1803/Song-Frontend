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

test("authStore initializes loading: false and guards malformed tokens", () => {
  const src = fs.readFileSync(path.join(root, "src/store/authStore.js"), "utf8");
  assert.match(src, /const initialToken = storedUser \? storedToken : null;/);
  assert.match(src, /loading:\s*false/);
});

test("index.html loads Google Fonts non-blockingly and sw.js bypasses gstatic.com", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /fonts\.googleapis\.com\/css2[^>]*media="print"[^>]*onload="this\.media='all'"/);
  assert.match(html, /<noscript>[\s\S]*fonts\.googleapis\.com\/css2[\s\S]*<\/noscript>/);

  const sw = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
  assert.match(sw, /url\.hostname\.includes\("gstatic\.com"\)/);
});
