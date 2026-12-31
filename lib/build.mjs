// Writes the app as plain files into site/, so any static host can serve it. The offers are the ones in data/ at that moment.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { load } from './refresh.mjs';
import { stores } from './stores.mjs';
import { payload } from './payload.mjs';

export async function build(out = fileURLToPath(new URL('../site/', import.meta.url))) {
  const d = await load();
  if (!d) throw new Error('No offers yet, run "npm run refresh" first');
  const shops = await stores();
  await rm(out, { recursive: true, force: true });
  await cp(fileURLToPath(new URL('../public/', import.meta.url)), out, { recursive: true });
  await mkdir(`${out}/api`, { recursive: true });
  await writeFile(`${out}/api/data.json`, JSON.stringify({ ...payload(d), static: true }));
  await writeFile(`${out}/api/stores.json`, JSON.stringify(shops));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { await build(); console.log('Built into site/'); }
