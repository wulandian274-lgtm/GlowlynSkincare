#!/usr/bin/env node
/**
 * Mengunduh daftar wilayah Indonesia (provinsi, kota/kabupaten, kecamatan, kelurahan/desa)
 * ke folder lokal assets/data/wilayah agar pilihan alamat di checkout tampil cepat,
 * tanpa internet dan tanpa bergantung pada layanan pihak ketiga.
 *
 * Cara pakai (cukup SEKALI, butuh Node.js 18+ dan koneksi internet):
 *     node tools/unduh-wilayah.js
 *
 * - Bisa dihentikan lalu dijalankan lagi: file yang sudah terunduh dilewati.
 * - Sumber dicoba berurutan sampai ada yang berhasil. Sumber sendiri (format emsifa):
 *     node tools/unduh-wilayah.js --base https://alamat-anda/api
 * - Jumlah permintaan sekitar 8.000, jadi proses memakan beberapa menit.
 *
 * Hasil (format sama dengan API emsifa):
 *   assets/data/wilayah/provinces.json
 *   assets/data/wilayah/regencies/{idProvinsi}.json
 *   assets/data/wilayah/districts/{idKota}.json
 *   assets/data/wilayah/villages/{idKecamatan}.json
 *
 * Sumber data: proyek open-source emsifa/api-wilayah-indonesia & ibnux/data-indonesia
 * (berbasis data Kemendagri). Periksa lisensi/ketentuan sumber sebelum dipakai komersial.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets', 'data', 'wilayah');
const CONCURRENCY = 8;
const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : null; };

const emsifa = (base, label) => ({
  label,
  prov: () => `${base}/provinces.json`,
  reg: (id) => `${base}/regencies/${id}.json`,
  dis: (id) => `${base}/districts/${id}.json`,
  vil: (id) => `${base}/villages/${id}.json`,
  map: (x) => ({ id: String(x.id), name: String(x.name), ...(x.postal_code ? { postal_code: String(x.postal_code) } : {}) })
});
const ibnux = {
  label: 'ibnux/data-indonesia',
  prov: () => 'https://ibnux.github.io/data-indonesia/provinsi.json',
  reg: (id) => `https://ibnux.github.io/data-indonesia/kabupaten/${id}.json`,
  dis: (id) => `https://ibnux.github.io/data-indonesia/kecamatan/${id}.json`,
  vil: (id) => `https://ibnux.github.io/data-indonesia/kelurahan/${id}.json`,
  map: (x) => ({ id: String(x.id), name: String(x.nama || x.name) })
};

const SOURCES = arg('--base')
  ? [emsifa(arg('--base').replace(/\/$/, ''), 'sumber khusus')]
  : [
      emsifa('https://www.emsifa.com/api-wilayah-indonesia/v2', 'emsifa v2'),
      ibnux
    ];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  let lastErr;
  for (let t = 1; t <= 4; t++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      let data = await res.json();
      if (data && Array.isArray(data.data)) data = data.data; // format v2: { data, meta }
      if (!Array.isArray(data)) throw new Error('format tidak dikenal');
      return data;
    } catch (e) { lastErr = e; await sleep(400 * t); }
  }
  throw new Error(`${url} -> ${lastErr.message}`);
}

function writeJson(file, list) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(list));
}
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

/** Unduh satu daftar bila belum ada; kembalikan isinya. */
async function ensure(src, kind, id, folder) {
  const file = id == null ? path.join(OUT, 'provinces.json') : path.join(OUT, folder, `${id}.json`);
  if (fs.existsSync(file)) return readJson(file);
  const url = id == null ? src.prov() : src[kind](id);
  const list = (await getJson(url)).map(src.map).filter((x) => x.id && x.name);
  writeJson(file, list);
  return list;
}

async function pool(items, worker) {
  let i = 0, done = 0;
  const total = items.length;
  const runners = Array.from({ length: Math.min(CONCURRENCY, total) }, async () => {
    while (i < total) {
      const item = items[i++];
      await worker(item);
      done++;
      if (done % 100 === 0 || done === total) process.stdout.write(`\r  ${done}/${total}   `);
    }
  });
  await Promise.all(runners);
  process.stdout.write('\n');
}

async function main() {
  let src = null, provinces = null;
  for (const s of SOURCES) {
    try {
      console.log(`Mencoba sumber: ${s.label} ...`);
      provinces = await ensure(s, 'prov', null);
      src = s;
      break;
    } catch (e) { console.log('  gagal:', e.message); }
  }
  if (!src) {
    console.error('\nSemua sumber gagal. Periksa koneksi internet, lalu jalankan lagi.');
    process.exit(1);
  }
  console.log(`Memakai: ${src.label}. Provinsi: ${provinces.length}`);

  console.log('Mengunduh kota/kabupaten ...');
  const regencies = [];
  await pool(provinces, async (p) => { regencies.push(...(await ensure(src, 'reg', p.id, 'regencies'))); });

  console.log('Mengunduh kecamatan ...');
  const districts = [];
  await pool(regencies, async (r) => { districts.push(...(await ensure(src, 'dis', r.id, 'districts'))); });

  console.log('Mengunduh kelurahan/desa ...');
  let villageCount = 0;
  await pool(districts, async (d) => { const list = await ensure(src, 'vil', d.id, 'villages'); villageCount += list.length; });

  console.log(`\nSelesai. ${provinces.length} provinsi, ${regencies.length} kota/kabupaten, ${districts.length} kecamatan, ${villageCount} kelurahan/desa.`);
  console.log('Data tersimpan di assets/data/wilayah. Muat ulang halaman checkout untuk memakainya.');
}

main().catch((e) => { console.error('\nGagal:', e.message); process.exit(1); });
