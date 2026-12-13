#!/usr/bin/env node
/*
  Checks run on every push (see .github/workflows/checks.yml), and locally with:
    node scripts/check-site.js
  - data/*.json files parse and every photo / food has its images and both languages
  - every local link, image, script and stylesheet in the HTML pages exists
  - every page in sitemap.xml exists
*/
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const errors = [];
const exists = (p) => fs.existsSync(path.join(root, p));
const readJson = (p) => {
  try { return JSON.parse(fs.readFileSync(path.join(root, p), "utf8")); }
  catch (e) { errors.push(p + ": " + e.message); return null; }
};
const bilingual = (where, obj, key, optional) => {
  const v = obj[key];
  if (v === undefined && optional) return;
  if (!v || typeof v !== "object" || !v.en || !v.tr) errors.push(where + ': "' + key + '" needs both "en" and "tr"');
};

// ----- JSON data -----
const trips = readJson("data/trips.json");
const tripIds = new Set(((trips && trips.trips) || []).map((t) => t.id));

const pics = readJson("data/pictures.json");
if (pics) {
  const ids = new Set();
  (pics.photos || []).forEach((p, i) => {
    const where = "data/pictures.json photo " + (p.id || "#" + i);
    if (!p.id) errors.push(where + ": missing id");
    if (ids.has(p.id)) errors.push(where + ": duplicate id");
    ids.add(p.id);
    ["title", "location", "city", "country"].forEach((k) => bilingual(where, p, k));
    ["date", "note"].forEach((k) => bilingual(where, p, k, true));
    if (!pics.themes || !pics.themes[p.theme]) errors.push(where + ': theme "' + p.theme + '" is not in "themes"');
    if (p.trip && !tripIds.has(p.trip)) errors.push(where + ': trip "' + p.trip + '" is not in data/trips.json');
    if (!exists("images/pictures/" + p.image + ".webp")) errors.push(where + ": missing images/pictures/" + p.image + ".webp");
    const thumb = (p.thumb || p.image + "-thumb");
    if (!exists("images/pictures/" + thumb + ".webp")) errors.push(where + ": missing images/pictures/" + thumb + ".webp");
  });
}

const foods = readJson("data/foods.json");
if (foods) {
  (foods.foods || []).forEach((f, i) => {
    const where = "data/foods.json food " + (f.id || "#" + i);
    ["dish", "country"].forEach((k) => bilingual(where, f, k));
    bilingual(where, f, "note", true);
    if (!f.place) errors.push(where + ": missing place");
    if (f.cookedBy !== "others" && f.cookedBy !== "me") errors.push(where + ': cookedBy must be "others" or "me"');
    if (f.trip && !tripIds.has(f.trip)) errors.push(where + ': trip "' + f.trip + '" is not in data/trips.json');
    ["", "-thumb"].forEach((s) => {
      if (!exists("images/foodiko/" + f.image + s + ".webp")) errors.push(where + ": missing images/foodiko/" + f.image + s + ".webp");
    });
  });
}

// ----- Local references in HTML -----
const pages = fs.readdirSync(root).filter((f) => f.endsWith(".html"));
pages.forEach((page) => {
  const html = fs.readFileSync(path.join(root, page), "utf8");
  const re = /(?:href|src)="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    let ref = m[1];
    if (/^(https?:|mailto:|tel:|#|data:)/.test(ref)) continue;
    ref = ref.split("#")[0].split("?")[0];
    if (!ref) continue;
    const target = ref.startsWith("/") ? ref.slice(1) : ref;
    if (target === "" ) continue;
    if (!exists(target)) errors.push(page + ": broken link " + m[1]);
  }
});

// ----- Sitemap -----
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
(sitemap.match(/<loc>([^<]+)<\/loc>/g) || []).forEach((loc) => {
  const url = loc.replace(/<\/?loc>/g, "");
  const p = url.replace("https://aakry.github.io/", "") || "index.html";
  if (!exists(p)) errors.push("sitemap.xml: " + url + " does not exist");
});

if (errors.length) {
  console.error("Site check found " + errors.length + " problem(s):\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("Site check passed: " + pages.length + " pages, " +
  ((pics && pics.photos.length) || 0) + " photos, " + ((foods && foods.foods.length) || 0) + " foods.");
