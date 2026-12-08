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

import { saavnToSong, getSmallThumbnail } from "../src/utils/saavn.js";

test("saavnToSong and getSmallThumbnail return 150x150 for list views while preserving 500x500", () => {
  const mapped = saavnToSong({
    id: "abc",
    name: "Track",
    duration: "200",
    artists: { primary: [{ name: "Artist" }] },
    image: [
      { quality: "50x50", url: "https://c.saavncdn.com/1/x-50x50.jpg" },
      { quality: "150x150", url: "https://c.saavncdn.com/1/x-150x150.jpg" },
      { quality: "500x500", url: "https://c.saavncdn.com/1/x-500x500.jpg" },
    ],
  });
  assert.equal(mapped.thumbnail, "https://c.saavncdn.com/1/x-500x500.jpg");
  assert.equal(mapped.thumbnailSmall, "https://c.saavncdn.com/1/x-150x150.jpg");

  assert.equal(
    getSmallThumbnail({ thumbnail: "https://c.saavncdn.com/1/x-500x500.webp" }),
    "https://c.saavncdn.com/1/x-150x150.webp"
  );
  assert.equal(
    getSmallThumbnail({ thumbnail: "https://example.com/cover-500x500.jpg" }),
    "https://example.com/cover-500x500.jpg"
  );
  assert.equal(getSmallThumbnail(null), "");

  const cardSrc = fs.readFileSync(path.join(root, "src/components/SongCard.jsx"), "utf8");
  assert.match(cardSrc, /getSmallThumbnail\(song\)/);
  assert.match(cardSrc, /loading="lazy"/);

  const playerSrc = fs.readFileSync(path.join(root, "src/components/Player.jsx"), "utf8");
  assert.match(playerSrc, /getSmallThumbnail\(song\)/);
});

test("A11y contrast tokens and Player/SongCard/LikeButton aria-labels are configured", () => {
  const css = fs.readFileSync(path.join(root, "src/index.css"), "utf8");
  assert.match(css, /--text-muted:\s*rgba\(255,\s*255,\s*255,\s*0\.62\)/);

  const theme = fs.readFileSync(path.join(root, "src/utils/theme.js"), "utf8");
  assert.match(theme, /--text-muted",\s*"rgba\(255,\s*255,\s*255,\s*0\.62\)"/);
  assert.match(theme, /--text-muted",\s*"rgba\(0,\s*0,\s*0,\s*0\.6\)"/);

  const sidebar = fs.readFileSync(path.join(root, "src/components/Sidebar.jsx"), "utf8");
  assert.equal(sidebar.includes("opacity: isActive ? 1 : 0.6"), false);

  const player = fs.readFileSync(path.join(root, "src/components/Player.jsx"), "utf8");
  assert.match(player, /aria-label=\{isPlaying \? "Pause" : "Play"\}/);
  assert.match(player, /aria-label="Next track"/);
  assert.match(player, /aria-label="Previous track"/);

  const card = fs.readFileSync(path.join(root, "src/components/SongCard.jsx"), "utf8");
  assert.match(card, /aria-label=\{`More options for \$\{song\.title\}`\}/);

  const like = fs.readFileSync(path.join(root, "src/components/LikeButton.jsx"), "utf8");
  assert.match(like, /aria-label=\{liked \? `Unlike \$\{song\.title\}` : `Like \$\{song\.title\}`\}/);
});

test("robots.txt exists, states private/no-AI policy, blocks AI bots, and keeps * crawlable", () => {
  const robots = fs.readFileSync(path.join(root, "public/robots.txt"), "utf8");
  assert.match(robots, /private/i);
  assert.match(robots, /no ai/i);
  for (const bot of ["GPTBot", "CCBot", "Google-Extended", "ClaudeBot", "anthropic-ai", "Bytespider", "PerplexityBot"]) {
    assert.match(robots, new RegExp(`User-agent:\\s*${bot}\\r?\\nDisallow:\\s*/`));
  }
  assert.match(robots, /User-agent:\s*\*\r?\nAllow:\s*\//);
});

import { decodeToken } from "../src/utils/jwt.js";

test("decodeToken handles base64url JWTs with -/_ and UTF-8, and rejects missing sub or malformed tokens", () => {
  const encodeBase64Url = (obj) =>
    Buffer.from(JSON.stringify(obj), "utf8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

  // Payload crafted to include '-' / '_' in base64url and UTF-8 characters
  const token = `hdr.${encodeBase64Url({
    sub: "user-123_abc",
    email: "a+b@example.com",
    user_metadata: { username: "Mk_?>~🎵" },
  })}.sig`;
  const decoded = decodeToken(token);
  assert.deepEqual(decoded, {
    id: "user-123_abc",
    email: "a+b@example.com",
    username: "Mk_?>~🎵",
  });

  // Rejects empty {} payload (missing sub) and malformed strings
  assert.equal(decodeToken(`hdr.${encodeBase64Url({})}.sig`), null);
  assert.equal(decodeToken("not-a-jwt"), null);
  assert.equal(decodeToken(null), null);

  const authSrc = fs.readFileSync(path.join(root, "src/store/authStore.js"), "utf8");
  assert.match(authSrc, /from "\.\.\/utils\/jwt"/);
});
