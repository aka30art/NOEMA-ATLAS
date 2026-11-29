# NOEMA ATLAS — Content Architecture

## Current taxonomy — Stage 1 and Stage 2

NOEMA ATLAS uses a three-level taxonomy:

**Domain → Subcategory → Individual prompt**

Cross-domain collections are separate curated shelves. They can reference a prompt without changing its domain ownership or duplicating its canonical record.

The current catalogue contains **15 domains and 144 subcategories**. Domain responsibility and routing boundaries, together with the complete subcategory map, are documented in [TAXONOMY-MAP.md](TAXONOMY-MAP.md).

### Domain ownership

- **ART** owns expressive image-making and visual artwork.
- **DESIGN** owns functional visual communication and design systems.
- **PHOTO** owns still-image capture and photographic interpretation.
- **VIDEO** owns time-based image-making and moving-image sequences.
- **AGENTS** owns AI-agent instructions, operations, tool use and evaluation.
- **MATERIALS** owns physical material identity, properties, manufacture and behaviour.
- **TEXTURES** owns surface appearance, pattern, wear and texture-map work.
- **EFFECTS** owns applied visual phenomena and treatments.
- **3D & OBJECTS** owns individual three-dimensional objects, assets and their construction.
- **WORLDS** owns complete built, natural and imagined environments.
- **AUDIO** owns music and sound creation and production.
- **GENERATIVE SYSTEMS** owns procedural and computational creative systems.
- **TOYS** owns physical play products and experiences.
- **COLLECTIBLES** owns collectible-first objects and collection systems.
- **COMPLEX & DETAIL** owns technically demanding creative studies where structure, fabrication, precision or performance materially affect the result.

### MATERIALS

MATERIALS contains **23 standalone universal material prompts**. The broad material families remain separate from the named types of glass and ceramics. Each of the 16 glass and ceramic types has its own universal prompt. Material prompts remain subject-neutral and do not inherit the advanced specification language of COMPLEX & DETAIL.

### COMPLEX & DETAIL

COMPLEX & DETAIL contains **200 advanced material studies organised into eight subcategories**: Wood & Timber; Metals & Alloys; Fibres & Textiles; Stone & Minerals; Glass & Ceramics; Polymers & Rubber; Paper, Board & Leather; and Composites & Finishes.

The 200 records are assigned to these subcategories using the material family already named in each title. Their prompt IDs, prompt text, tags, status, visibility and collection relationships remain unchanged. This structure replaces the previous generic catch-all specialism with material-specific advanced routing.

### Collections

Six curated collections remain cross-discipline shelves:

- MATERIAL ATLAS
- CHROMATIC SYSTEMS
- STYLE OPERATORS
- CREATIVE WORKFLOWS
- ANIME & CARTOON
- TOYS & COLLECTIBLES

Each prompt has one canonical record and may be indexed in multiple collections through `collectionIds`. Each collection maintains a reciprocal `promptIds` index. The content validator checks both sides of this relationship.

## Catalogue size and storage

The catalogue contains **2,823 published public prompt records across 15 domains**, plus **220 named style-reference records**. MATERIALS contains 23 universal prompt records; COMPLEX & DETAIL contains 200 advanced material studies. The other original domains retain their published records.

The original base records remain in `data/prompts.json`; domain-specific additions are stored in `data/prompts/<domain-id>.json`. The app merges these datasets into a searchable library.

## Phase 2A.2 — Static application

This repository is the canonical source of public NOEMA ATLAS content. The application remains static and deploys through GitHub Pages. No external service or runtime backend is introduced.

## Data ownership

- `data/*.json` contains public, repository-managed catalogue content.
- `schemas/*.schema.json` defines stable record contracts.
- Browser-local saved prompts and custom vault records remain personal to the current browser.
- Git history is the authoritative revision history for repository-managed content.
- Prompt-level `version` is a content revision number, distinct from Git commit history.

## Stable identifiers

Prompt IDs are lowercase slugs and are treated as permanent references. Titles and display names may change without changing IDs. Relationships use IDs, not array positions or display labels. The taxonomy migration preserves every existing prompt ID and collection reference.

## Prompt record

Required fields: `id`, `title`, `domainId`, `description`, `tags`, `prompt`, `status`, `visibility`, `version`, `subcategoryId`.

Optional extension fields include timestamps, collection references, model compatibility and parameters. New fields must be documented and schema-validated.

## Dataset envelope

Every catalogue dataset uses:

```json
{ "schemaVersion": "1.0.0", "items": [] }
```

## Future portability

The record contracts are backend-neutral. A future account or synchronisation layer may add user ownership and storage adapters without changing public content IDs or the catalogue model. No credentials, tokens or secrets may be committed or shipped to the browser.
