# NOEMA ATLAS

**Creative Intelligence & Prompt Ecosystem** — *Explore the unbuilt.*

A responsive, dependency-free static web app for the NOEMA ATLAS creative prompt ecosystem, styled in the approved dark Swiss / brutalist identity.

## Features
- Discover dashboard and 15 creative domains with a documented domain → subcategory → prompt hierarchy
- 2,823 published, searchable prompts across 15 domains; MATERIALS contains 23 universal material prompts, while COMPLEX & DETAIL organises 200 advanced studies into eight material-family specialisms
- Six curated collections, including dedicated ANIME & CARTOON and TOYS & COLLECTIBLES specialist libraries
- Domain catalogues are stored in separate JSON files and merged into one searchable library. Glass and ceramics are split into individual material types, each with its own universal prompt. The complete domain and subcategory definitions are documented in [the taxonomy map](docs/TAXONOMY-MAP.md).
- Prompt library pagination renders 36 records per page
- Cross-category collection indexing: one prompt record can appear in multiple relevant collections
- Searchable and filterable prompt archive by domain, collection and tag
- Prompt detail dialog with copy and save actions
- Modular prompt builder with editable construction fields
- Collections, Materials Lab, Effects Lab, Style Systems, Photography, 3D / CG and Workflows
- Saved prompts and custom prompt vault using browser localStorage
- Responsive desktop, tablet and mobile layouts

## GitHub Pages deployment
1. Open repository **Settings → Pages**.
2. Select **GitHub Actions** as the build and deployment source.
3. Save. The included workflow builds and publishes the static app on pushes to `main` and manual workflow runs.

The workflow validates the app, uploads the Pages artifact and deploys it.

## Local preview
Run `python3 -m http.server 8080` from the repository root and visit `http://localhost:8080`. The app fetches its JSON catalogue over HTTP; opening `index.html` directly with `file://` is not supported.

## Project files
- `index.html` — application shell and screens
- `styles.css` — design tokens, layout and responsive components
- `app.js` — dataset loading, navigation, search, prompt builder and browser-local persistence
- `.github/workflows/deploy.yml` — GitHub Pages deployment

## Scope and data
This is the GitHub-only static catalogue release. Public catalogue content is versioned in Git. Saved data and custom prompts are stored only in the current browser. There is no authentication, cross-device sync, hosted database or external AI model execution yet. Do not put secrets or API keys in client-side code; those capabilities require a backend.

## Brand tokens
Ink `#0B0D0C` · Graphite `#191D1B` · Industrial `#292E2B` · Concrete `#777B77` · Off-white `#F0F0E9` · Acid Lime `#D6FF00`


## Phase 2D — Specialist taxonomy and style references
- 12 creative disciplines are organised into 96 specialist subcategories (8 per discipline).
- Every published domain prompt is assigned to one specialist subcategory. Domain filters expose subcategory counts and support a simple discipline → specialism → prompt browsing path.
- The searchable library includes 2,400 domain prompts plus 220 named style-reference prompts (60 anime, 60 cartoons, 50 video games and 50 brands).
- The Style & IP Reference Index contains 60 anime series, 60 cartoons, 50 video-game franchises and 50 brand references. Brand references are classified into 13 industry filters: Automotive & Mobility, Apparel & Footwear, Luxury Fashion, Watches & Accessories, Consumer Technology, Gaming & Entertainment, Food & Beverage, Energy Drinks, Home & Furniture, Toys & Play, Beauty & Personal Care, Aerospace & Space Research, and Media & Publishing. Each entry has its own copy-ready advertising prompt and can be loaded into the Prompt Builder. The original 40 references are retained.
- Prompt refinement removes repetitive generic endings and adds a focused production-quality instruction relevant to the prompt's specialist category.
- Named references are used as visual-language guidance for original work. Brand marks should be supplied/authorised; protected characters, exact frames and franchise logos are not recreated by default.
- The six curated collections remain cross-discipline shelves and are not replaced by the specialist taxonomy.


## Phase 2F — Brand Advertising Studio
- All 50 brand references now carry advertising-first prompt direction and a structured brand advertising DNA profile: positioning, hero products, campaign territories, audience and copy tone.
- The Brand Advertising Studio appears when BRANDS is selected in the Style DNA index.
- Random Brand Ad selects across all 50 brands by default, or within the selected industry filter.
- Randomise This Brand keeps the chosen/current brand while generating a new advertising execution; New Campaign Concept creates a different campaign direction for that brand.
- Generated prompts combine the brand profile with industry-compatible campaign formats, scenes, compositions and lighting. Prompts can be copied or loaded into Prompt Builder.
- Randomisation runs locally in the browser; no external AI service, backend or API key is required.
