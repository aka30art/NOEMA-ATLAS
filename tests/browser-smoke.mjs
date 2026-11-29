import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const basePath = "/NOEMA-ATLAS/";
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (!pathname.startsWith(basePath)) { res.writeHead(404).end("Not found"); return; }
  const relativePath = pathname.slice(basePath.length) || "index.html";
  const file = path.resolve(root, relativePath);
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403).end("Forbidden"); return;
  }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

const listen = () => new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(4173, "127.0.0.1", resolve);
});
await listen();
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
  page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  const datasetResponses = new Map();
  page.on("response", response => {
    const url = new URL(response.url());
    if (url.pathname.includes("/data/")) datasetResponses.set(url.pathname, response.status());
  });
  await page.goto("http://127.0.0.1:4173/NOEMA-ATLAS/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => {
    const status = document.querySelector(".status")?.textContent || "";
    return status.includes("SYSTEM ONLINE") || status.includes("CONTENT UNAVAILABLE");
  }, { timeout: 15000 });
  const startupStatus = await page.locator(".status").innerText();
  if (!startupStatus.includes("SYSTEM ONLINE")) {
    throw new Error("NOEMA ATLAS startup failed. " + JSON.stringify({
      status: startupStatus,
      toast: await page.locator("#toast").innerText(),
      datasetResponses: [...datasetResponses],
      pageErrors,
      consoleErrors,
      failedRequests
    }, null, 2));
  }

  await page.waitForFunction(() => document.querySelectorAll("#cards .card").length > 0);
  assert.equal(await page.title(), "NOEMA ATLAS");
  assert.equal(await page.locator("#domains .domain").count(), 15, "all creative domains render");
  assert.equal(await page.locator("#collections-home .collection").count(), 6, "all collections render");
  assert.equal(await page.locator("#style-reference-list .style-card").count(), 220, "expanded named style reference index renders");
  assert.equal(await page.locator("#style-reference-count").innerText(), "220 REFERENCES", "all specific style references are counted");
  assert.equal(await page.locator("#cards .card").count(), 36, "library renders one page of prompts");
  assert.equal(await page.locator("#tags").count(), 0, "the global tag-chip bank is removed from the library UI");
  assert.equal(await page.locator("#count").innerText(), "3,043 MATCHING RECORDS", "all published universal prompts and style references are indexed");
  assert.equal(await page.locator("#lab-list .lab").count(), 30, "all creative lab references render");
  assert.equal(await page.locator("#workflow-list .lab").count(), 4, "all workflows render");
  assert.equal(datasetResponses.size, 24, "all nine base datasets and fifteen domain prompt datasets load");
  assert.ok([...datasetResponses].every(([url, status]) => url.startsWith("/NOEMA-ATLAS/data/") && status === 200), "datasets load from the GitHub Pages project path");
  assert.match(await page.locator(".status").innerText(), /SYSTEM ONLINE/);

  await page.locator('nav button[data-view="library"]').click();
  const domainValues = await page.locator("#domain option").evaluateAll(options => options.map(option => option.value).filter(value => value !== "all"));
  assert.equal(domainValues.length, 15, "all fifteen domains are available");
  for (const domain of domainValues) {
    await page.locator("#domain").selectOption(domain);
    const expectedPromptCount = domain === "MATERIALS" ? 23 : 200;
    assert.equal(await page.locator("#count").innerText(), `${expectedPromptCount} MATCHING RECORDS`, `${domain} has its expected published prompt count`);
    assert.equal(await page.locator("#cards .card").count(), Math.min(36, expectedPromptCount), `${domain} first page renders the expected number of prompts`);
    const expectedSpecialisms = domain === "DESIGN" ? 14 : domain === "3D & OBJECTS" ? 11 : domain === "MATERIALS" ? 23 : 8;
    assert.equal(await page.locator("#subcategory option").count(), expectedSpecialisms + 1, `${domain} has the expected populated specialist categories`);
    await page.locator("#subcategory").selectOption({ index: 1 });
    assert.ok(Number((await page.locator("#count").innerText()).split(" ")[0].replace(/,/g, "")) > 0, `${domain} subcategory filter returns prompts`);
    await page.locator("#subcategory").selectOption("all");
  }
  await page.locator("#domain").selectOption("MATERIALS");
  const materialTypes = ["glass-soda-lime","glass-borosilicate","glass-lead-crystal","glass-optical","glass-stained","glass-fused","glass-dichroic","glass-tempered","ceramic-porcelain","ceramic-bone-china","ceramic-stoneware","ceramic-earthenware","ceramic-terracotta","ceramic-raku","ceramic-celadon","ceramic-technical"];
  for (const materialType of materialTypes) {
    await page.locator("#subcategory").selectOption(materialType);
    assert.equal(await page.locator("#count").innerText(), "1 MATCHING RECORDS", materialType + " has its own universal prompt");
    await page.locator("#cards [data-open]").first().click();
    const materialPrompt = await page.locator("#detail-prompt").innerText();
    assert.ok(materialPrompt.length > 250, materialType + " prompt is substantive");
    assert.doesNotMatch(materialPrompt, /material contrast|layered complexity|directional flow|variation key/i, materialType + " is free of the former complexity template");
    await page.locator("#close").click();
  }
  await page.locator("#domain").selectOption("COMPLEX & DETAIL");
  assert.equal(await page.locator("#count").innerText(), "200 MATCHING RECORDS", "all former advanced material prompts are preserved in Complex & Detail");
  assert.equal(await page.locator("#subcategory option").count(), 9, "Complex & Detail exposes eight material-family specialisms");
  const complexFamilies = [
    ["complex-wood-timber", 25, "Wood & Timber"],
    ["complex-metals-alloys", 26, "Metals & Alloys"],
    ["complex-fibres-textiles", 25, "Fibres & Textiles"],
    ["complex-stone-minerals", 25, "Stone & Minerals"],
    ["glass-ceramics", 25, "Glass & Ceramics"],
    ["complex-polymers-rubber", 25, "Polymers & Rubber"],
    ["complex-paper-leather", 24, "Paper, Board & Leather"],
    ["complex-detail-general", 25, "Composites & Finishes"]
  ];
  for (const [subcategoryId, expected, family] of complexFamilies) {
    await page.locator("#subcategory").selectOption(subcategoryId);
    assert.equal(await page.locator("#count").innerText(), expected + " MATCHING RECORDS", family + " advanced studies are routed to their specialist category");
    assert.ok((await page.locator("#cards h3").first().innerText()).startsWith(family + " —"), family + " category contains its own material-family records");
  }
  await page.locator("#subcategory").selectOption("all");
  await page.locator("#domain").selectOption("all");
  await page.locator("#pagination [data-page=\"next\"]").click();
  assert.match(await page.locator("#pagination .page-status").innerText(), /PAGE 2 \/ 85/);
  await page.locator("#pagination [data-page=\"previous\"]").click();
  const firstCard = page.locator("#cards .card").first();
  const firstTitle = await firstCard.locator("h3").innerText();
  await firstCard.locator("[data-open]").click();
  assert.equal(await page.locator("#detail-title").innerText(), firstTitle);
  assert.ok(await page.locator("#modal").evaluate(el => el.classList.contains("open")));
  await page.locator("#detail-save").click();
  await page.locator("#close").click();
  await page.locator('nav button[data-view="saved"]').click();
  assert.equal(await page.locator("#saved-list .card").count(), 1, "saved prompt persists in local storage");

  await page.locator('nav button[data-view="builder"]').click();
  assert.ok(await page.locator("#fields input").count() >= 5);
  assert.notEqual(await page.locator("#output").inputValue(), "");
  assert.equal(await page.locator("#builder-mode-title").innerText(), "CHAOTIC MODE");
  assert.ok(Number((await page.locator("#output-words").innerText()).split(" ")[0]) > 0);

  await page.locator('[data-builder-mode="build"]').click();
  assert.equal(await page.locator("#builder-mode-title").innerText(), "BUILD MODE");
  assert.ok(await page.locator("#mode-build").isVisible());
  await page.locator("#builder-medium").selectOption({ label: "PRODUCT CAMPAIGN" });
  await page.locator("#builder-domain").selectOption(["design","3d-objects","collectibles"]);
  assert.match(await page.locator("#output").inputValue(), /DESIGN \/ COMMUNICATION \+ 3D & OBJECTS \+ COLLECTIBLES \/ TCG/, "Build mode composes compatible directions across disciplines");
  await page.locator('[data-builder-mode="chaotic"]').click();
  assert.match(await page.locator("#output").inputValue(), /DESIGN \/ COMMUNICATION \+ 3D & OBJECTS \+ COLLECTIBLES \/ TCG/, "Chaotic mode preserves cross-discipline blending");

  await page.locator('[data-builder-mode="purpose"]').click();
  assert.equal(await page.locator("#builder-mode-title").innerText(), "PURPOSE MODE");
  assert.ok(await page.locator("#fields").isHidden(), "purpose mode prioritises the brief input");
  const purposeBrief = "A cinematic launch campaign for a next-generation electric performance car, with a bold silhouette and dramatic studio lighting";
  await page.locator("#purpose-brief").fill(purposeBrief);
  await page.locator("#purpose-deliverable").selectOption("campaign");
  await page.locator("#purpose-interpret").click();
  assert.equal(await page.locator("#builder-mode-title").innerText(), "BUILD MODE", "interpreting a brief returns to editable Build mode");
  assert.equal(await page.locator("#builder-medium").inputValue(), "PRODUCT CAMPAIGN");
  assert.equal(await page.locator('#fields input[data-field="subject"]').inputValue(), purposeBrief);
  assert.match(await page.locator("#output").inputValue(), /Output medium: PRODUCT CAMPAIGN/);

  await page.locator('[data-builder-mode="chaotic"]').click();
  await page.locator("#chaos-level").selectOption("controlled");
  const lockedSubject = await page.locator('#fields input[data-field="subject"]').inputValue();
  await page.locator('#fields input[data-lock="subject"]').check();
  await page.locator("#chaos-reroll").click();
  assert.equal(await page.locator('#fields input[data-field="subject"]').inputValue(), lockedSubject, "locked components remain unchanged during reroll");
  await page.locator('#fields input[data-lock="subject"]').uncheck();
  await page.locator("#chaos-reroll").click();
  assert.notEqual(await page.locator('#fields input[data-field="subject"]').inputValue(), lockedSubject, "unlocked components are rerolled");

  await page.locator("#filter").fill("samurai-champloo");
  assert.ok(Number((await page.locator("#count").innerText()).split(" ")[0].replace(/,/g, "")) > 0, "hidden tag metadata remains searchable in the library");
  await page.locator("#filter").fill("");
  await page.locator("#search").fill("cinematic");
  await page.locator('nav button[data-view="library"]').click();
  const filteredCount = Number((await page.locator("#count").innerText()).split(" ")[0].replace(/,/g, ""));
  assert.ok(filteredCount > 0 && filteredCount < 2440, "global search narrows the indexed prompt set");

  await page.locator("#search").fill("");
  await page.locator('nav button[data-view="collections"]').click();
  await page.locator("#style-type").selectOption("anime");
  assert.equal(await page.locator("#style-reference-list .style-card").count(), 60, "all 60 anime references are filterable");
  await page.locator("#style-type").selectOption("cartoon");
  assert.equal(await page.locator("#style-reference-list .style-card").count(), 60, "all 60 cartoon references are filterable");
  await page.locator("#style-type").selectOption("game");
  assert.equal(await page.locator("#style-reference-list .style-card").count(), 50, "all 50 video-game references are filterable");
  await page.locator("#style-type").selectOption("brand");
  assert.equal(await page.locator("#style-reference-list .style-card").count(), 50, "all 50 brand references are filterable");
  assert.equal(await page.locator("#style-industry option").count(), 14, "all thirteen brand industries plus the all-industries option are available");
  const industryExpectations = {
    "automotive-mobility": 10,
    "apparel-footwear": 11,
    "luxury-fashion": 7,
    "watches-accessories": 3,
    "consumer-technology": 6,
    "gaming-entertainment": 3,
    "food-beverage": 4,
    "energy-drinks": 1,
    "home-furniture": 1,
    "toys-play": 1,
    "beauty-personal-care": 1,
    "aerospace-space-research": 1,
    "media-publishing": 1
  };
  for (const [industry, expected] of Object.entries(industryExpectations)) {
    await page.locator("#style-industry").selectOption(industry);
    assert.equal(await page.locator("#style-reference-list .style-card").count(), expected, `${industry} industry filter returns the expected brands`);
    assert.ok(await page.locator("#style-reference-list .style-card").first().getAttribute("data-industry") === industry);
  }
  await page.locator("#style-industry").selectOption("all");
  assert.equal(await page.locator("#style-reference-list .style-card").count(), 50, "all brand references return when industry filter is reset");
  assert.ok(await page.locator("#brand-ad-studio").isVisible(), "Brand Advertising Studio appears when BRANDS is selected");
  assert.equal(await page.locator("#brand-ad-brand option").count(), 51, "brand selector contains random option and all 50 brands");
  await page.locator("#brand-ad-random").click();
  assert.ok(await page.locator("#brand-ad-result").isVisible(), "random brand advertisement is generated");
  const randomBrandMeta = await page.locator("#brand-ad-result-meta").innerText();
  const randomBrandPrompt = await page.locator("#brand-ad-result-prompt").innerText();
  assert.match(randomBrandPrompt, /BRAND POSITIONING:/);
  assert.match(randomBrandPrompt, /CAMPAIGN FORMAT:/);
  assert.match(randomBrandPrompt, /HERO PRODUCT \/ SERVICE:/);
  assert.match(randomBrandPrompt, /COPY AND TRADEMARKS:/);
  assert.ok(randomBrandMeta.length > 0);
  await page.locator("#brand-ad-variation").click();
  assert.ok((await page.locator("#brand-ad-result-prompt").innerText()).length > 300, "same-brand variation generates a complete prompt");
  await page.locator("#brand-ad-concept").click();
  assert.ok((await page.locator("#brand-ad-result-prompt").innerText()).length > 300, "new campaign concept generates a complete prompt");
  await page.locator("#brand-ad-use").click();
  assert.match(await page.locator("#fields input[data-field=reference]").inputValue(), /Brand Advertising DNA/);
  assert.match(await page.locator("#fields input[data-field=styleDna]").inputValue(), /Create an original, production-ready advertising campaign/);
  await page.locator('nav button[data-view="collections"]').click();
  await page.locator("#style-type").selectOption("brand");
  await page.locator("#style-industry").selectOption("automotive-mobility");
  assert.equal(await page.locator("#brand-ad-brand option").count(), 11, "industry selection limits random brand options to the ten automotive brands plus random");
  await page.locator("#brand-ad-random").click();
  assert.match(await page.locator("#brand-ad-result-meta").innerText(), /AUTOMOTIVE & MOBILITY/);

  await page.locator("#style-type").selectOption("all");
  await page.locator("#style-reference-list [data-style-use]").first().click();
  assert.notEqual(await page.locator("#fields input[data-field=styleDna]").inputValue(), "", "style reference loads into the prompt builder");
  await page.locator('nav button[data-view="library"]').click();
  await page.locator("#collection").selectOption("anime-cartoon");
  assert.equal(await page.locator("#cards .card").count(), 10, "specialist Anime & Cartoon collection filters correctly");
  await page.locator("#collection").selectOption("toys-collectibles");
  assert.equal(await page.locator("#cards .card").count(), 10, "specialist Toys & Collectibles collection filters correctly");
  assert.deepEqual(pageErrors, [], "no uncaught browser errors");
  console.log("NOEMA ATLAS browser smoke passed: data rendering, 15-domain taxonomy, eight COMPLEX & DETAIL specialisms, prompt detail, save flow, builder, global search and zero page errors.");
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
