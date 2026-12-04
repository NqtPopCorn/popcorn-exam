import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const VIRTUAL_ID = 'virtual:aptis-catalog';
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_ID;

function scanPublicData() {
  const dataDir = path.resolve(process.cwd(), 'public/data');
  if (!fs.existsSync(dataDir)) return [];

  const files = fs.readdirSync(dataDir);
  const catalog: Array<{
    id: string;
    skill: 'listening' | 'reading';
    prefix: string;
    label: string;
    testJsonPath: string;
    manifestPath?: string;
    _order: number;
  }> = [];

  for (const file of files) {
    const lMatch = file.match(/^aptis_listening_test_(\d+)\.json$/i);
    if (lMatch) {
      const num = Number(lMatch[1]);
      const pad = String(num).padStart(2, '0');
      const prefix = `test${pad}`;
      catalog.push({
        id: `listening_${prefix}`,
        skill: 'listening',
        prefix,
        label: `Listening — Practice Test ${pad}`,
        testJsonPath: `data/${file}`,
        manifestPath: `data/audio-manifest-${prefix}.json`,
        _order: num,
      });
      continue;
    }

    const rMatch = file.match(/^aptis_reading_test_(\d+)\.json$/i);
    if (rMatch) {
      const num = Number(rMatch[1]);
      const pad = String(num).padStart(2, '0');
      const prefix = `reading${pad}`;
      catalog.push({
        id: `reading_test${pad}`,
        skill: 'reading',
        prefix,
        label: `Reading — Practice Test ${pad}`,
        testJsonPath: `data/${file}`,
        _order: num,
      });
    }
  }

  return catalog
    .sort((a, b) => a.skill.localeCompare(b.skill) || a._order - b._order)
    .map(({ _order, ...item }) => item);
}

function aptisDataCatalogPlugin(): Plugin {
  return {
    name: 'aptis-data-catalog',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_ID) {
        const items = scanPublicData();
        return `export const TEST_CATALOG = ${JSON.stringify(items, null, 2)};`;
      }
    },
    configureServer(server) {
      const dataDir = path.resolve(process.cwd(), 'public/data');
      server.watcher.add(dataDir);
      const reloadIfDataChanged = (changedPath: string) => {
        if (changedPath.startsWith(dataDir)) {
          const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
          if (mod) server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }
      };
      server.watcher.on('add', reloadIfDataChanged);
      server.watcher.on('unlink', reloadIfDataChanged);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), aptisDataCatalogPlugin()],
});