# Virtual factory: credits and licences

Rules (spec §4.4):
- Only CC0, public domain or MIT material.
- No pictures from search results or manufacturers' websites, no brand logos and no AI-generated images.
- Every external file is listed here, with its source, author, licence and date.

## Drawings made for 4SiM (no external files)

| What | Where | Author | Licence | Date |
|---|---|---|---|---|
| 37 isometric asset drawings (machines, storage, safety equipment, building parts, furniture) | `src/lib/factory/assets/types/*.tsx` | 4SiM project | Same as the 4SiM code | 8 Dec 2026 |
| People with protective-equipment layers | `src/lib/factory/assets/person.tsx` | 4SiM project | Same as the 4SiM code | 8 Dec 2026 |
| 10 safety-sign pictograms | `src/lib/factory/assets/signs.tsx` | 4SiM project | Same as the 4SiM code | 8 Dec 2026 |

**About the safety signs:** they follow the ISO 7010 colour and shape code:
- green square: safe condition;
- red square: fire equipment;
- blue circle: mandatory action;
- yellow triangle: warning;
- red circle with a bar: prohibition.

The pictograms are our own simplified drawings, not copies of the standard's artwork. If real ISO 7010 files are added later (for example, public-domain files from Wikimedia Commons), store them under `public/factory/signs/` and add one row per file below. Check each file's licence on its own page.

## Third-party packages

| What | Source | Licence | Notes |
|---|---|---|---|
| Small UI icons (stopwatch, gauge, file, warning, person) | `lucide-react`, https://lucide.dev | ISC (permissive, equivalent to MIT) | Already used across the app. Approved in the design note (§5.4) instead of adding Tabler Icons. |

## External files

None yet.
