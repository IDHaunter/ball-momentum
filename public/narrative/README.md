# Narrative content

Narrative stories are standalone JSON documents and do not belong inside physics-level files.

- `level-000.json` is the optional global introduction (`A Little Light in the Belt`).
- `level-001.json` through `level-999.json` are optional per-level mission comics.
- `images/` is reserved for later illustrated panel artwork. Until image assets are supplied, the viewer uses its original vector comic artwork, selected by each panel's `art` key.

Each panel preserves the approved narrative copy and includes an accessible `visualDescription`. Use `art` to select the built-in vector placeholder, or provide an optional `image` such as `images/level-001-01.webp`; the viewer will use the image and fall back to the vector placeholder if the file is missing. Image paths must stay under `images/`. Supported dialogue can be supplied as either a single `speaker` / `dialogue` pair or a `dialogues` array. The global intro may define an `endCard` with a title and optional button label.
