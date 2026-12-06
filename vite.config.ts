import { readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { generateLevelManifest } from './scripts/generate-level-manifest.mjs';

const LEVELS_DIRECTORY = resolve(process.cwd(), 'public/levels');
const LEVELS_API_PREFIX = '/__level-editor/levels';

/** Local development API that lets the editor save directly into public/levels. */
function levelEditorFilesPlugin(): Plugin {
  return {
    name: 'ball-momentum-level-editor-files',
    async buildStart() {
      await generateLevelManifest();
    },
    async configureServer(server) {
      await generateLevelManifest();
      const refreshFromFileChange = (filePath: string): void => {
        const isLevelOrChapter = /[/\\]public[/\\]levels[/\\](?:level-\d{3}\.json|chapters\.json)$/i.test(filePath);
        const isNarrative = /[/\\]public[/\\]narrative[/\\]level-\d{3}\.json$/i.test(filePath);
        if (isLevelOrChapter || isNarrative) {
          void generateLevelManifest().catch((error) => server.config.logger.error(
            `[campaign manifest] ${error instanceof Error ? error.message : String(error)}`,
          ));
        }
      };
      server.watcher.on('add', refreshFromFileChange);
      server.watcher.on('change', refreshFromFileChange);
      server.watcher.on('unlink', refreshFromFileChange);
      server.middlewares.use(async (request, response, next) => {
        const requestUrl = new URL(request.url ?? '/', 'http://localhost');
        if (!requestUrl.pathname.startsWith(LEVELS_API_PREFIX)) {
          next();
          return;
        }

        const sendJson = (statusCode: number, value: unknown): void => {
          response.statusCode = statusCode;
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(value));
        };

        try {
          const route = requestUrl.pathname.slice(LEVELS_API_PREFIX.length);
          if (route === '' || route === '/') {
            if (request.method !== 'GET') {
              sendJson(405, { error: 'Method not allowed.' });
              return;
            }
            const entries = await readdir(LEVELS_DIRECTORY, { withFileTypes: true });
            const files = entries
              .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.json')
                && entry.name !== 'manifest.json' && entry.name !== 'chapters.json')
              .map((entry) => entry.name)
              .sort((left, right) => left.localeCompare(right));
            sendJson(200, { files });
            return;
          }

          const encodedName = route.replace(/^\/+/, '');
          let fileName: string;
          try {
            fileName = decodeURIComponent(encodedName);
          } catch {
            sendJson(400, { error: 'Invalid file name encoding.' });
            return;
          }
          if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.json$/i.test(fileName) || fileName.includes('..')) {
            sendJson(400, { error: 'Use a simple .json file name without folders or special characters.' });
            return;
          }

          const filePath = resolve(LEVELS_DIRECTORY, fileName);
          if (dirname(filePath) !== LEVELS_DIRECTORY) {
            sendJson(400, { error: 'Invalid file path.' });
            return;
          }

          if (request.method === 'GET') {
            const content = await readFile(filePath, 'utf8');
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.setHeader('Cache-Control', 'no-store');
            response.end(content);
            return;
          }

          if (request.method === 'PUT') {
            // Vite is configured with host:true for LAN access; keep file writes local to this machine.
            const remoteAddress = request.socket.remoteAddress;
            const isLoopback = remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1';
            if (!isLoopback) {
              sendJson(403, { error: 'Saving project levels is only allowed from this computer.' });
              return;
            }
            const originHeader = request.headers.origin;
            if (originHeader) {
              try {
                if (new URL(originHeader).host !== request.headers.host) {
                  sendJson(403, { error: 'Cross-origin project file writes are not allowed.' });
                  return;
                }
              } catch {
                sendJson(403, { error: 'Invalid request origin.' });
                return;
              }
            }
            const chunks: Buffer[] = [];
            let totalBytes = 0;
            for await (const chunk of request) {
              const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
              totalBytes += buffer.length;
              if (totalBytes > 10 * 1024 * 1024) {
                sendJson(413, { error: 'Level JSON exceeds the 10 MB limit.' });
                return;
              }
              chunks.push(buffer);
            }
            const content = Buffer.concat(chunks).toString('utf8');
            let parsed: unknown;
            try {
              parsed = JSON.parse(content);
            } catch {
              sendJson(400, { error: 'The request body is not valid JSON.' });
              return;
            }
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              sendJson(400, { error: 'A level must be a JSON object.' });
              return;
            }
            const existed = await readFile(filePath, 'utf8').then(() => true).catch(() => false);
            const campaignFile = /^level-(\d{3})\.json$/i.exec(fileName);
            if (campaignFile && fileName !== fileName.toLowerCase()) {
              sendJson(400, { error: 'Campaign level files must use the exact lower-case name format level-NNN.json.' });
              return;
            }
            if (campaignFile) {
              const levelId = fileName.slice(0, -5);
              const levelNumber = Number(campaignFile[1]);
              const levelRecord = parsed as Record<string, unknown>;
              if (levelRecord.id !== levelId || typeof levelRecord.title !== 'string' || !levelRecord.title.trim()) {
                sendJson(400, { error: `${fileName} must contain matching id "${levelId}" and a non-empty title.` });
                return;
              }

              const existingCampaignFiles = (await readdir(LEVELS_DIRECTORY, { withFileTypes: true }))
                .filter((entry) => entry.isFile() && /^level-\d{3}\.json$/.test(entry.name));
              if (!existed && levelNumber !== existingCampaignFiles.length + 1) {
                sendJson(409, { error: `Campaign files must be created sequentially. The next file is level-${String(existingCampaignFiles.length + 1).padStart(3, '0')}.json.` });
                return;
              }

              const chapterConfig = JSON.parse(await readFile(resolve(LEVELS_DIRECTORY, 'chapters.json'), 'utf8')) as {
                chapters?: Array<{ id?: string; levelStart?: number; levelEnd?: number }>;
              };
              const chapter = chapterConfig.chapters?.find((item) =>
                typeof item.levelStart === 'number' && typeof item.levelEnd === 'number'
                && levelNumber >= item.levelStart && levelNumber <= item.levelEnd,
              );
              if (!chapter) {
                sendJson(409, { error: `Level ${levelId} is not assigned to a chapter. Add its number to a chapter range in public/levels/chapters.json, then save again.` });
                return;
              }
            }
            const previousContent = existed ? await readFile(filePath, 'utf8') : null;
            await writeFile(filePath, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
            try {
              if (/^level-\d{3}\.json$/.test(fileName)) await generateLevelManifest();
            } catch (error) {
              if (previousContent !== null) await writeFile(filePath, previousContent, 'utf8');
              else await unlink(filePath).catch(() => undefined);
              throw error;
            }
            sendJson(200, { saved: true, created: !existed, fileName });
            return;
          }

          sendJson(405, { error: 'Method not allowed.' });
        } catch (error) {
          const code = (error as NodeJS.ErrnoException).code;
          if (code === 'ENOENT') sendJson(404, { error: 'Level file not found.' });
          else sendJson(500, { error: error instanceof Error ? error.message : 'Level file operation failed.' });
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [levelEditorFilesPlugin()],
  server: { host: true },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      input: {
        game: resolve(process.cwd(), 'index.html'),
        editor: resolve(process.cwd(), 'editor.html'),
      },
    },
  },
});
