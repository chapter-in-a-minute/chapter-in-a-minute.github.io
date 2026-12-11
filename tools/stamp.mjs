#!/usr/bin/env node
// stamp.mjs — يزامن <meta name="app-build"> في index.html مع BUILD اللي في sw.js.
// الهدف: الختم ما يتكتبش بالإيد، فما يكذبش على الجهاز اللي بنقيس عليه.
// الاستخدام:
//   node tools/stamp.mjs --dir .            # يظبط الختم على BUILD
//   node tools/stamp.mjs --dir . --check    # يفحص بس، ويفشل لو مش متطابقين
import fs from 'node:fs';

const args = process.argv.slice(2);
const dirIdx = args.indexOf('--dir');
const root = dirIdx >= 0 ? args[dirIdx + 1] : '.';
const checkOnly = args.includes('--check');

const swPath = root + '/sw.js';
const htmlPath = root + '/index.html';
const sw = fs.readFileSync(swPath, 'utf8');
const m = sw.match(/const BUILD = '([^']+)';/) || sw.match(/const V='([^']+)';/);
if (!m) { console.error('stamp: BUILD (or V) not found in sw.js'); process.exit(2); }
const build = m[1];

let h = fs.readFileSync(htmlPath, 'utf8');
const re = /<meta name="app-build" content="([^"]*)">/;
const cur = h.match(re);
if (!cur) { console.error('stamp: <meta name="app-build"> not found in index.html'); process.exit(2); }

if (cur[1] === build) { console.log('stamp: in sync — ' + build); process.exit(0); }
if (checkOnly) { console.error(`stamp: MISMATCH — app-build="${cur[1]}" BUILD="${build}"`); process.exit(1); }

h = h.replace(re, `<meta name="app-build" content="${build}">`);
fs.writeFileSync(htmlPath, h);
console.log(`stamp: app-build ${cur[1]} -> ${build}`);
