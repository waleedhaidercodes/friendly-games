// Writes www/assets/index.json listing the art and sound files present. Run: node tools/asset-index.mjs
import { readdirSync, writeFileSync } from 'node:fs';
const root = new URL('../www/assets/', import.meta.url);
const list = [];
for (const dir of ['img', 'sfx']) {
  for (const f of readdirSync(new URL(dir + '/', root))) if (/\.(png|mp3)$/.test(f)) list.push(`${dir}/${f}`);
}
writeFileSync(new URL('index.json', root), JSON.stringify(list.sort(), null, 1) + '\n');
console.log(`assets/index.json: ${list.length} files`);
