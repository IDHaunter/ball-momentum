import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function generateLevelManifest(projectRoot = process.cwd()) {
  const levelsDirectory = resolve(projectRoot, 'public/levels');
  const narrativeDirectory = resolve(projectRoot, 'public/narrative');
  const chaptersConfigPath = resolve(levelsDirectory, 'chapters.json');
  const config = JSON.parse(await readFile(chaptersConfigPath, 'utf8'));
  if (config.schemaVersion !== 1 || !Array.isArray(config.chapters) || config.chapters.length === 0) {
    throw new Error('public/levels/chapters.json must contain schemaVersion 1 and at least one chapter.');
  }

  const chapterIds = new Set();
  const chapterOrders = new Set();
  for (const [index, chapter] of config.chapters.entries()) {
    if (!chapter || typeof chapter.id !== 'string' || typeof chapter.title !== 'string'
      || typeof chapter.description !== 'string' || !Number.isInteger(chapter.order) || chapter.order < 1
      || !Number.isInteger(chapter.levelStart) || !Number.isInteger(chapter.levelEnd)
      || chapter.levelStart < 1 || chapter.levelEnd > 999 || chapter.levelStart > chapter.levelEnd
      || chapterIds.has(chapter.id) || chapterOrders.has(chapter.order)) {
      throw new Error(`Invalid or duplicate chapter definition at index ${index + 1}: ${chapter?.id ?? '<unknown>'}`);
    }
    chapterIds.add(chapter.id);
    chapterOrders.add(chapter.order);
  }
  const orderedChapters = [...config.chapters].sort((a, b) => a.order - b.order);
  for (let index = 0; index < orderedChapters.length; index += 1) {
    const chapter = orderedChapters[index];
    const expectedStart = index === 0 ? 1 : orderedChapters[index - 1].levelEnd + 1;
    if (chapter.order !== index + 1 || chapter.levelStart !== expectedStart) {
      throw new Error(`Chapter ${chapter.id} must be ordered consecutively and start at level-${String(expectedStart).padStart(3, '0')}.`);
    }
  }
  if (orderedChapters.at(-1).levelEnd !== 999) {
    throw new Error('Chapter ranges must reserve the full campaign range through level-999.');
  }

  const entries = await readdir(levelsDirectory, { withFileTypes: true });
  const numberedFiles = entries
    .filter((entry) => entry.isFile() && /^level-\d{3}\.json$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));

  const numbers = numberedFiles.map((name) => Number(name.match(/\d+/)?.[0]));
  for (let index = 0; index < numbers.length; index += 1) {
    const expected = index + 1;
    if (numbers[index] !== expected) {
      throw new Error(`Campaign levels must be contiguous from 001. Expected level-${String(expected).padStart(3, '0')}.json, found level-${String(numbers[index]).padStart(3, '0')}.json.`);
    }
  }

  const levels = [];
  for (const [index, file] of numberedFiles.entries()) {
    const raw = JSON.parse(await readFile(resolve(levelsDirectory, file), 'utf8'));
    const id = file.slice(0, -5);
    if (raw.id !== id || typeof raw.title !== 'string' || !raw.title.trim()) {
      throw new Error(`${file} must have matching id "${id}" and a non-empty title.`);
    }
    const order = numbers[index];
    const chapter = config.chapters.find((item) => order >= item.levelStart && order <= item.levelEnd);
    if (!chapter) throw new Error(`${file} is not assigned to a chapter in chapters.json.`);
    let narrativeFile;
    try {
      await readFile(resolve(narrativeDirectory, `${id}.json`), 'utf8');
      narrativeFile = `${id}.json`;
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
    levels.push({
      id,
      file,
      order,
      title: raw.title,
      ...(typeof raw.description === 'string' ? { description: raw.description } : {}),
      chapterId: chapter.id,
      ...(narrativeFile ? { narrativeFile } : {}),
    });
  }

  const manifest = {
    schemaVersion: 1,
    chapters: [...config.chapters].sort((a, b) => a.order - b.order),
    levels,
  };
  await writeFile(resolve(levelsDirectory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const manifest = await generateLevelManifest();
  console.log(`Generated campaign manifest with ${manifest.levels.length} level(s).`);
}
