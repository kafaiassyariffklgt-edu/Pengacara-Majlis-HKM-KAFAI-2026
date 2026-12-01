/* bina-data.mjs — tukar data/skrip.json kepada data/skrip.js
   supaya index.html boleh dibuka terus (file://) tanpa pelayan.
   Guna: node scripts/bina-data.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const masuk = join(root, 'data', 'skrip.json');
const keluar = join(root, 'data', 'skrip.js');

let data;
try {
  data = JSON.parse(readFileSync(masuk, 'utf8'));
} catch (e) {
  console.error('❌ Gagal membaca data/skrip.json: ' + e.message);
  process.exit(1);
}

if (!data || !Array.isArray(data.segmen) || !data.segmen.length) {
  console.error('❌ data/skrip.json mesti ada medan "segmen" (array) yang tidak kosong.');
  process.exit(1);
}

let ralat = 0;
data.segmen.forEach((s, i) => {
  if (!s || typeof s.id !== 'string' || !s.id) {
    console.error(`❌ segmen[${i}] tiada "id".`);
    ralat++;
  }
  if (!Array.isArray(s.blok)) {
    console.error(`❌ segmen[${i}] (${s && s.id}) tiada "blok" (array).`);
    ralat++;
  }
});
if (ralat) process.exit(1);

const isi = '/* DIJANA AUTOMATIK daripada data/skrip.json — jangan edit fail ini. */\n' +
  'window.SKRIP = ' + JSON.stringify(data, null, 2) + ';\n';

writeFileSync(keluar, isi, 'utf8');
console.log(`✅ data/skrip.js dijana — ${data.segmen.length} segmen.`);
