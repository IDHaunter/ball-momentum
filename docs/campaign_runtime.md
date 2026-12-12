# Campaign progression and runtime comics

Use this document when changing campaign catalogues, chapter metadata, unlock/progress behaviour, or the JSON comics loaded by the game. Narrative world-building and the story design for Levels 001–010 live in [`chapter_01_the_smiley_belt.md`](./chapter_01_the_smiley_belt.md); this document does not restate that story.

## Campaign catalogue

Campaign Mode and Physics Sandbox are separate entry paths. Only numbered campaign levels are included in campaign progression. The Sandbox is loaded directly and does not become a campaign entry.

The campaign data files are:

- `public/levels/level-NNN.json` — one numbered campaign level per file; `id` must match the filename without `.json`.
- `public/levels/chapters.json` — ordered chapter definitions and inclusive level-number ranges.
- `public/levels/manifest.json` — generated catalogue consumed by the browser runtime. Do not edit it by hand.
- `public/levels/physics-sandbox.json` — standalone Physics Sandbox level.

`scripts/generate-level-manifest.mjs` creates the manifest from the numbered level files and chapter definitions. It includes a `narrativeFile` entry when a matching `public/narrative/level-NNN.json` file exists. Numbered campaign files must be contiguous from `001`; their IDs must match their filenames; the configured chapter ranges must be consecutive, non-overlapping, and cover levels `001`–`999`. The generation step fails when these invariants are not met.

The manifest is generated automatically by the `predev`, `preeditor`, and `prebuild` npm lifecycle scripts. The Vite development plugin also regenerates it when campaign level, chapter, or matching narrative files change. When adding a campaign level, update the appropriate chapter range in `chapters.json` and create the next sequential `level-NNN.json` file. Do not hand-maintain the generated manifest.

## Campaign progression and saved progress

- The first catalogue level is unlocked for a new player.
- Completing a level unlocks the next catalogue level.
- A completed level remains replayable; replaying an earlier level does not remove later unlocks.
- The game stores campaign progress in browser local storage. Sandbox completion is excluded from campaign progress.
- Successful campaign runs update the fastest completion time and highest Like count independently for that level. The campaign cards display whichever personal-best values exist.

The current progress record uses `ball-momentum.progress.v3`. It stores completed level IDs, best times, best Like counts, the last-played campaign level, and the IDs of story comics already shown. Existing V1/V2 progress records migrate to V3; older one- or two-digit level IDs are normalised to the three-digit form. Player preferences use the separate `ball-momentum.preferences.v1` key.

## Runtime comic files

Comic text and panel data are kept outside the physics-level JSON:

- `public/narrative/level-000.json` — optional global introduction shown when Campaign Mode is first entered.
- `public/narrative/level-NNN.json` — optional comic associated with the matching campaign level.
- `public/narrative/images/` — optional panel artwork referenced by a panel's `image` property.

A missing comic is allowed and does not prevent the campaign or level from loading. The global introduction is shown once before the campaign selection screen; it can also be reopened from the main menu. A level's comic is shown on its first launch before the level starts. It can be reopened from the campaign selection card and, while playing, from the pause menu. Story display is optional and does not change physics or level progression. The viewer presents all panels in one scrollable page, in two columns on wider screens and one column on narrow screens.

### JSON shape

A narrative document has `schemaVersion: 1`, an `id`, a `title`, and a non-empty ordered `panels` array. `subtitle` and `endCard` are optional. Each panel requires an `id`, a `visualDescription`, and either an `art` key for the built-in vector illustration or an `image` path. `caption` is optional.

Dialogue can be represented either by a single `speaker` / `dialogue` pair or by a `dialogues` array containing `{ "speaker", "text", "emotion?" }` entries. When `dialogues` is present, the viewer uses that array instead of the single pair. `endCard` contains a required `title` and an optional `buttonLabel`.

Example:

```json
{
  "schemaVersion": 1,
  "id": "level-001",
  "title": "First Momentum",
  "subtitle": "HOME ROCK · A QUIET START",
  "panels": [
    {
      "id": "home-morning",
      "art": "home-rock",
      "visualDescription": "The player smiley rests on a grassy ledge.",
      "caption": "Home Rock. A quiet corner of the Smiley Belt.",
      "speaker": "Player",
      "dialogue": "Lovely day for a roll."
    }
  ],
  "endCard": {
    "title": "BALL MOMENTUM — THE SMILEY BELT",
    "buttonLabel": "LET'S ROLL"
  }
}
```

The runtime loader requires a valid schema version, document ID/title, at least one panel, and the required panel fields. If `image` is supplied, it must be a relative file path under `images/` and use a supported image extension (`png`, `webp`, `jpg`, `jpeg`, or `avif`). If an image fails to load in the viewer, the panel falls back to its built-in vector artwork. Keep `visualDescription` useful as accessible alternative text even when an image is supplied.

## Runtime implementation map

- `src/campaign/CampaignCatalogRepository.ts` — loads and validates the generated campaign manifest.
- `src/campaign/CampaignProgression.ts` — pure level-unlock and next-level rules.
- `src/campaign/NarrativeRepository.ts` — loads and checks optional narrative JSON.
- `src/campaign/CampaignTypes.ts` — campaign, narrative, and progress TypeScript types.
- `src/platform/Storage/LocalStorageProgressRepository.ts` — local progress/preferences persistence and migration.
- `src/app/GameApplication.ts` — campaign/story navigation and first-view behaviour.
- `src/ui/NarrativeViewerPanel.ts` and `src/ui/ComicArtwork.ts` — comic rendering and vector-art fallback.
- `scripts/generate-level-manifest.mjs` — generated campaign manifest.

The runtime JSON is the source for the words and panels players actually see. The Chapter 1 Markdown brief is the source for intended story continuity and design requirements. When a comic's copy changes, update the corresponding runtime JSON; when the agreed story design changes, update the Markdown brief as well. Do not put comic copy into `public/levels/*.json`.
