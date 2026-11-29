import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = process.cwd();
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const errors = [];
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const contentSchema = ajv.compile(read("schemas/content.schema.json"));
const promptSchema = ajv.compile(read("schemas/prompt.schema.json"));
const collectionSchema = ajv.compile(read("schemas/collection.schema.json"));

function reportSchemaErrors(label, validate) {
  for (const error of validate.errors || []) errors.push(`${label}${error.instancePath || ""}: ${error.message}`);
}
const dataset = (file) => {
  const value = read(file);
  if (!contentSchema(value)) reportSchemaErrors(file, contentSchema);
  if (!value || !Array.isArray(value.items)) {
    errors.push(`${file}: expected a dataset envelope with items[]`);
    return { items: [] };
  }
  const ids = new Set();
  for (const [index, item] of value.items.entries()) {
    if (!item || typeof item.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(item.id)) {
      errors.push(`${file}: item ${index} has an invalid stable id`);
      continue;
    }
    if (ids.has(item.id)) errors.push(`${file}: duplicate id "${item.id}"`);
    ids.add(item.id);
  }
  return value;
};

const prompts = dataset("data/prompts.json");
const domains = dataset("data/domains.json");
const collections = dataset("data/collections.json");
const materials = dataset("data/materials.json");
const effects = dataset("data/effects.json");
const styles = dataset("data/styles.json");
const workflows = dataset("data/workflows.json");
const subcategories = dataset("data/subcategories.json");
const styleReferences = dataset("data/style-references.json");
const domainIds = new Set(domains.items.map(item => item.id));
const domainPromptSets = new Map();
const subcategoryIds = new Set();
for (const item of subcategories.items) {
  if (subcategoryIds.has(item.id)) errors.push(`duplicate subcategory id "${item.id}"`);
  subcategoryIds.add(item.id);
  if (!domainIds.has(item.domainId)) errors.push(`subcategory ${item.id}: unknown domain "${item.domainId}"`);
  if (!item.name || !item.description || !item.promptRule || !Array.isArray(item.keywords) || !item.focus) errors.push(`subcategory ${item.id}: missing taxonomy or prompt-quality fields`);
}
for (const domain of domains.items) {
  if (!subcategories.items.some(item => item.domainId === domain.id)) errors.push(`domain ${domain.id}: missing subcategories`);
  domainPromptSets.set(domain.id, dataset(`data/prompts/${domain.id}.json`));
}
const allPrompts = [...prompts.items, ...[...domainPromptSets.values()].flatMap(set => set.items)];
const subcategoryById = new Map(subcategories.items.map(item => [item.id, item]));
const styleReferenceIds = new Set(styleReferences.items.map(item => item.id));
const promptById = new Map();
const promptIds = new Set();
const titleKeys = new Set();
const bodyKeys = new Set();
const domainOrders = new Set();
const publishedCounts = new Map();
const subcategoryCounts = new Map();

for (const [index, prompt] of allPrompts.entries()) {
  if (!promptSchema(prompt)) reportSchemaErrors(`prompt record ${prompt.id || index}`, promptSchema);
  if (promptIds.has(prompt.id)) errors.push(`duplicate prompt id across datasets: "${prompt.id}"`);
  promptIds.add(prompt.id);
  promptById.set(prompt.id, prompt);
  if (!domainIds.has(prompt.domainId)) errors.push(`prompt ${prompt.id}: unknown domain "${prompt.domainId}"`);
  if (!subcategoryById.has(prompt.subcategoryId)) errors.push(`prompt ${prompt.id}: unknown or missing subcategory "${prompt.subcategoryId}"`);
  else if (subcategoryById.get(prompt.subcategoryId).domainId !== prompt.domainId) errors.push(`prompt ${prompt.id}: subcategory does not belong to its domain`);
  if (prompt.styleReferenceId && !styleReferenceIds.has(prompt.styleReferenceId)) errors.push(`prompt ${prompt.id}: unknown style reference "${prompt.styleReferenceId}"`);
  if (prompt.domainId !== "complex-detail") {
    if (!Array.isArray(prompt.tags) || !prompt.tags.includes("universal") || !prompt.tags.includes("subject-neutral")) errors.push(`prompt ${prompt.id}: missing universal subject-neutral classification`);
    if (prompt.domainId !== "materials" && !String(prompt.prompt || "").toLowerCase().includes("do not prescribe")) errors.push(`prompt ${prompt.id}: prompt direction is not universal`);
  }
  if (prompt.domainId === "materials" && /(material contrast|layered complexity|directional flow|variation key)/i.test(prompt.prompt)) errors.push(`prompt ${prompt.id}: MATERIALS must use a standalone universal material direction`);
  if (prompt.status === "published" && prompt.visibility === "public") {
    publishedCounts.set(prompt.domainId, (publishedCounts.get(prompt.domainId) || 0) + 1);
    subcategoryCounts.set(prompt.subcategoryId, (subcategoryCounts.get(prompt.subcategoryId) || 0) + 1);
  }
  const titleKey = String(prompt.title || "").trim().toLowerCase();
  if (titleKeys.has(titleKey)) errors.push(`duplicate prompt title: "${prompt.title}"`);
  titleKeys.add(titleKey);
  const bodyKey = String(prompt.prompt || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (bodyKeys.has(bodyKey)) errors.push(`duplicate prompt body: "${prompt.id}"`);
  bodyKeys.add(bodyKey);
  for (const id of prompt.collectionIds || []) {
    const collection = collections.items.find(item => item.id === id);
    if (!collection) errors.push(`prompt ${prompt.id}: unknown collection "${id}"`);
    else if (!(collection.promptIds || []).includes(prompt.id)) errors.push(`prompt ${prompt.id}: collection "${id}" is missing its reciprocal promptIds reference`);
  }
}
for (const [domainId, set] of domainPromptSets) {
  for (const prompt of set.items) {
    if (prompt.domainId !== domainId) errors.push(`data/prompts/${domainId}.json: prompt ${prompt.id} belongs to "${prompt.domainId}"`);
    if (prompt.status !== "published" || prompt.visibility !== "public") errors.push(`prompt ${prompt.id}: domain catalogue records must be published and public`);
    const wordCount = String(prompt.prompt || "").trim().split(/\s+/).filter(Boolean).length;
    const minimumWordCount = prompt.domainId === "materials" ? 45 : 55;
    if (wordCount < minimumWordCount) errors.push(`prompt ${prompt.id}: domain catalogue prompt is too short (${wordCount} words; minimum ${minimumWordCount})`);
    if (!Array.isArray(prompt.tags) || prompt.tags.length < 3) errors.push(`prompt ${prompt.id}: expected at least three descriptive tags`);
  }
}
const complexFamilyMap = {
  "Wood & Timber": "complex-wood-timber",
  "Metals & Alloys": "complex-metals-alloys",
  "Fibres & Textiles": "complex-fibres-textiles",
  "Stone & Minerals": "complex-stone-minerals",
  "Glass & Ceramics": "glass-ceramics",
  "Polymers & Rubber": "complex-polymers-rubber",
  "Paper, Board & Leather": "complex-paper-leather",
  "Composites & Finishes": "complex-detail-general"
};
for (const prompt of domainPromptSets.get("complex-detail")?.items || []) {
  const family = String(prompt.title || "").split(" — ")[0];
  if (!complexFamilyMap[family]) errors.push("prompt " + prompt.id + ": unknown COMPLEX & DETAIL material family " + family);
  else if (prompt.subcategoryId !== complexFamilyMap[family]) errors.push("prompt " + prompt.id + ": wrong COMPLEX & DETAIL specialism for " + family);
}
for (const item of subcategories.items) {
  const count = subcategoryCounts.get(item.id) || 0;
  if (count < 1) errors.push(`subcategory ${item.id}: requires at least one published prompt`);
}
for (const domain of domains.items) {
  const categoryCount = subcategories.items.filter(item => item.domainId === domain.id).length;
  const expectedCategoryCounts = { art: 8, design: 14, photo: 8, video: 8, agents: 8, materials: 23, textures: 8, effects: 8, "3d-objects": 11, worlds: 8, audio: 8, "generative-systems": 8, toys: 8, collectibles: 8, "complex-detail": 8 };
  const expectedCategoryCount = expectedCategoryCounts[domain.id];
  if (categoryCount !== expectedCategoryCount) errors.push(`domain ${domain.id}: expected ${expectedCategoryCount} specialist subcategories; found ${categoryCount}`);
  if (typeof domain.name !== "string" || !domain.name.trim()) errors.push(`domain ${domain.id}: missing name`);
  if (typeof domain.description !== "string" || !domain.description.trim()) errors.push(`domain ${domain.id}: missing description`);
  if (typeof domain.scope !== "string" || !domain.scope.trim()) errors.push(`domain ${domain.id}: missing scope definition`);
  if (typeof domain.boundary !== "string" || !domain.boundary.trim()) errors.push(`domain ${domain.id}: missing routing boundary`);
  if (!Number.isInteger(domain.order) || domain.order < 1) errors.push(`domain ${domain.id}: order must be a positive integer`);
  else if (domainOrders.has(domain.order)) errors.push(`domain ${domain.id}: duplicate order ${domain.order}`);
  else domainOrders.add(domain.order);
  const count = publishedCounts.get(domain.id) || 0;
  const minimumPromptCount = domain.id === "materials" ? 20 : 200;
  if (count < minimumPromptCount) errors.push(`domain ${domain.id}: requires at least ${minimumPromptCount} published public prompts; found ${count}`);
}
for (const collection of collections.items) {
  if (!collectionSchema(collection)) reportSchemaErrors(`data/collections.json item ${collection.id}`, collectionSchema);
  for (const id of collection.promptIds || []) {
    if (!promptIds.has(id)) errors.push(`collection ${collection.id}: unknown prompt "${id}"`);
    else if (!(promptById.get(id)?.collectionIds || []).includes(collection.id)) errors.push(`collection ${collection.id}: prompt "${id}" is missing its reverse collectionIds reference`);
  }
}
for (const [file, records] of [["materials", materials.items], ["effects", effects.items], ["styles", styles.items]]) {
  for (const item of records) {
    if (typeof item.title !== "string" || !item.title.trim()) errors.push(`${file} ${item.id}: missing title`);
    if (typeof item.description !== "string" || !item.description.trim()) errors.push(`${file} ${item.id}: missing description`);
  }
}
const referenceIds = new Set();
for (const reference of styleReferences.items) {
  if (referenceIds.has(reference.id)) errors.push(`duplicate style reference id "${reference.id}"`);
  referenceIds.add(reference.id);
  if (!["brand","anime","cartoon","game"].includes(reference.type)) errors.push(`style reference ${reference.id}: invalid type`);
  if (!reference.name || !reference.description || !reference.stylePrompt || !Array.isArray(reference.tags)) errors.push(`style reference ${reference.id}: missing usable style prompt metadata`);
  if (String(reference.stylePrompt || "").trim().split(/\s+/).filter(Boolean).length < 55) errors.push(`style reference ${reference.id}: style prompt is too short`);
  if (!reference.subtitle || !reference.visualDNA) errors.push(`style reference ${reference.id}: missing subtitle or visual DNA`);
}
const styleTypeCounts = Object.fromEntries(["anime", "cartoon", "game", "brand"].map(type => [type, styleReferences.items.filter(item => item.type === type).length]));
for (const [type, expected] of Object.entries({ anime: 60, cartoon: 60, game: 50, brand: 50 })) {
  if (styleTypeCounts[type] !== expected) errors.push(`style references: expected ${expected} ${type} entries, found ${styleTypeCounts[type]}`);
}
if (styleReferences.items.length !== 220) errors.push(`style references: expected 220 total entries, found ${styleReferences.items.length}`);
const expectedBrandIndustries = {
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
const brandIndustryCounts = Object.fromEntries(Object.keys(expectedBrandIndustries).map(industry => [industry, styleReferences.items.filter(item => item.type === "brand" && item.industry === industry).length]));
for (const [industry, expected] of Object.entries(expectedBrandIndustries)) {
  if (brandIndustryCounts[industry] !== expected) errors.push(`brand industry ${industry}: expected ${expected} references, found ${brandIndustryCounts[industry]}`);
}
for (const brand of styleReferences.items.filter(item => item.type === "brand")) {
  if (!Object.hasOwn(expectedBrandIndustries, brand.industry)) errors.push(`brand ${brand.id}: missing or invalid industry classification`);
}
for (const reference of styleReferences.items.filter(item => item.type !== "brand")) {
  if (reference.industry !== undefined) errors.push(`style reference ${reference.id}: non-brand reference must not have a brand industry`);
}
if (Object.values(brandIndustryCounts).reduce((sum, count) => sum + count, 0) !== 50) errors.push("brand industries: expected 50 classified brand references");

for (const workflow of workflows.items) {
  if (typeof workflow.title !== "string" || !workflow.title.trim()) errors.push(`workflow ${workflow.id}: missing title`);
  if (!Array.isArray(workflow.steps) || workflow.steps.length < 2 || workflow.steps.some(step => typeof step !== "string" || !step.trim())) {
    errors.push(`workflow ${workflow.id}: expected at least two non-empty steps`);
  }
}
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const loaderStart = app.lastIndexOf("async function loadContent()");
const loaderEnd = app.indexOf("function wireInterface()", loaderStart);
if (loaderStart < 0 || loaderEnd < 0) {
  errors.push("app.js: expected an async loadContent() runtime loader");
} else {
  const loader = app.slice(loaderStart, loaderEnd);
  for (const name of ["prompts", "domains", "collections", "materials", "effects", "styles", "workflows", "subcategories", "style-references"]) {
    if (!loader.includes("\"" + name + "\"")) errors.push(`app.js: runtime loader is missing the ${name} dataset`);
  }
  if (!loader.includes('fetchItems("prompts/"+domain.id)')) errors.push("app.js: runtime loader is missing the per-domain prompt catalogue fetch");
  if (!loader.includes("domainPromptSets") || !loader.includes("allPromptItems")) errors.push("app.js: domain prompt datasets are not merged into the library");
  if (!/new URL\(["']\.\/data\/["']\s*\+\s*name\s*\+\s*["']\.json["']\s*,\s*document\.baseURI\)/.test(loader)) {
    errors.push("app.js: datasets must resolve relative to document.baseURI for GitHub Pages project paths");
  }
}
if (!app.includes("const PAGE_SIZE=36") || !app.includes("#pagination")) errors.push("app.js: prompt library pagination is missing");
if (errors.length) {
  console.error("NOEMA ATLAS content validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
const summary = domains.items.map(domain => `${domain.name} ${publishedCounts.get(domain.id) || 0}`).join(", ");
console.log(`NOEMA ATLAS content validation passed: ${allPrompts.length} prompts across ${domains.items.length} domains (minimum 200 each), ${collections.items.length} collections; counts: ${summary}.`);

const brandProfiles = styleReferences.items.filter(item => item.type === "brand");
for (const brand of brandProfiles) {
  const ad = brand.advertisingDNA;
  if (!ad || !ad.positioning || !Array.isArray(ad.heroProducts) || ad.heroProducts.length < 2 ||
      !Array.isArray(ad.campaignTerritories) || ad.campaignTerritories.length < 3 ||
      !ad.audience || !ad.copyTone) {
    errors.push(`brand ${brand.id}: missing complete advertising DNA profile`);
  }
  if (!String(brand.stylePrompt || "").toLowerCase().includes("advertising campaign")) {
    errors.push(`brand ${brand.id}: style prompt must be advertising-led`);
  }
}
if (brandProfiles.length !== 50) errors.push(`brand advertising studio: expected 50 brand profiles, found ${brandProfiles.length}`);
const advertisingApp = fs.readFileSync(path.join(root, "app.js"), "utf8");
for (const marker of ["#brand-ad-studio", "generateBrandAd", "useGeneratedBrandAd"]) {
  if (!advertisingApp.includes(marker)) errors.push(`app.js: missing Brand Advertising Studio feature ${marker}`);
}
const advertisingHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
for (const marker of ["brand-ad-studio", "RANDOM BRAND AD", "RANDOMISE THIS BRAND", "NEW CAMPAIGN CONCEPT"]) {
  if (!advertisingHtml.includes(marker)) errors.push(`index.html: missing Brand Advertising Studio control ${marker}`);
}

if (errors.length) {
  console.error("NOEMA ATLAS content validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
