// Builds the 3D ship assets the killmail page loads, so the site serves every
// file itself: CCP's SDE names each ship's SOF DNA, the client resources come
// from caldariprimeponyclub's mirror, and the result is packed into gzip
// bundles under public/ships with public/ship-index.json describing them.
//
// Files used by one hull go in that hull's bundle; files used by several go in
// shared bundles of files used by exactly the same hulls, so each is stored
// once and no hull downloads what it does not use. Textures are cut to
// TEXTURE_CAP by dropping mips and hull meshes keep only LOD 320.
//
// Downloads are cached in .cache/ship-assets by their resfile hash, so a new
// EVE build only fetches what changed.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { capDds } from './dds.mjs';
import { keepLod } from './gr2.mjs';

const MIRROR = 'https://caldariprimeponyclub.com';
const RESOURCES = `${MIRROR}/eve/latest/resources/`;
const SDE = 'https://sde.evetech.net/tranquility/latest/';
const IMAGES = 'https://images.evetech.net/types/';
const RENDER_SIZE = 256;
const USER_AGENT = 'killboard-ship-assets/1';
const CACHE = '.cache/ship-assets';
const OBJECTS = join(CACHE, 'objects');
const RENDERS = join(CACHE, 'renders');
const OUT_DIR = 'public/ships';
const INDEX = 'public/ship-index.json';
const TEXTURE_CAP = 512;
const MESH_LOD = 320;
/** Bump when processing changes, so cached processed files are redone. */
const PROCESS_VERSION = `t${TEXTURE_CAP}-l${MESH_LOD}-v1`;
/** Raw bytes per bundle part, and bytes per served file (Pages allows 25 MiB). */
const PART_BYTES = 16 * 1024 * 1024;
const CHUNK_BYTES = 20 * 1024 * 1024;
const CONCURRENCY = 24;

/** Loaded by the engine itself rather than named in any ship's files. */
const SOF_GENERIC = 'dx9/model/spaceobjectfactory/generic.black';
const COMMON_FILES = [
  'dx9/scene/preview/generic.black',
  SOF_GENERIC,
  'fisfx/vds/visualdamagecontroller.black',
  'texture/global/film_grain_noise.png',
  'texture/global/noise32cube_volume.dds',
  'graphics/effect.dx11/managed/space/specialfx/lensflares/occludermanagement.sm_depth',
];
const COMMON_DIRECTORIES = [
  'dx9/model/spaceobjectfactory/materials/', // referenced by name from factions and races
  'texture/fx/ies_lighting/', // referenced by hash from light sets
  'fisfx/impact/',
  'graphics/effect.dx11/managed/space/postprocess/',
  'graphics/effect.dx11/managed/space/system/',
  'graphics/effect.dx11/managed/space/booster/',
  'graphics/effect.dx11/managed/space/decals/v5/',
  'graphics/effect.dx11/managed/space/specialfx/volumetric/',
  'graphics/effect.dx11/managed/space/spaceobject/v5/fx/impact/',
  'graphics/effect.dx11/managed/space/spaceobject/fx/', // lights, glows and hazes picked by the engine
  'dx9/model/booster/',
];
/** SOF records name hull shaders relative to this, and the engine may use their skinned twin. */
const SOF_SHADERS = 'graphics/effect.dx11/managed/space/spaceobject/v5/';
const SOF_SHADER_NAME = /(?:[a-z0-9_]+\/)*[a-z0-9_]+\.fx(?![a-z0-9_])/gi;
/** Hangar scenes, launch drones and module effects: never seen in the preview. */
const EXCLUDED = ['dx9/model/hangar/', 'fisfx/'];
const REFERENCE = /res:\/[\x21-\x7e]+?\.[A-Za-z0-9_]+(?![A-Za-z0-9_])/g;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(url, init = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, headers: { 'User-Agent': USER_AGENT, ...init.headers } });
      if (response.status < 500 && response.status !== 429) return response;
      if (attempt >= 5) return response;
    } catch (error) {
      if (attempt >= 5) throw error;
    }
    await sleep(500 * 2 ** attempt);
  }
}

async function eachLimited(items, run) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
    while (next < items.length) await run(items[next++]);
  }));
}

function gunzipIfNeeded(bytes) {
  return bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
}

async function jsonLines(url, each) {
  const response = await request(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const text = Buffer.from(gunzipIfNeeded(new Uint8Array(await response.arrayBuffer()))).toString('utf8');
  for (const line of text.split('\n')) if (line.trim()) each(JSON.parse(line));
}

/** typeID -> DNA for every published ship with a SOF graphic. */
async function shipDnas() {
  const response = await request(SDE, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`SDE release: HTTP ${response.status}`);
  const { tables } = await response.json();
  const shipGroups = new Set();
  await jsonLines(tables.groups.jsonl.url, (group) => {
    if (group.categoryID === 6) shipGroups.add(group.groupID);
  });
  const graphicOf = new Map();
  await jsonLines(tables.types.jsonl.url, (type) => {
    if (type.published && shipGroups.has(type.groupID) && type.graphicID) graphicOf.set(type.typeID, type.graphicID);
  });
  const dnaOf = new Map();
  await jsonLines(tables.graphics.jsonl.url, (graphic) => {
    if (graphic.sofHullName && graphic.sofFactionName && graphic.sofRaceName) {
      dnaOf.set(graphic.graphicID, `${graphic.sofHullName}:${graphic.sofFactionName}:${graphic.sofRaceName}`.toLowerCase());
    }
  });
  const types = new Map();
  for (const [typeID, graphicID] of graphicOf) if (dnaOf.has(graphicID)) types.set(typeID, dnaOf.get(graphicID));
  return types;
}

async function mirrorBuild() {
  const response = await request(`${MIRROR}/eve/latest/`);
  if (!response.ok) throw new Error(`Mirror: HTTP ${response.status}`);
  return String((await response.json()).build);
}

function normalize(path) {
  let normalized = path.replace(/^res:\//i, '').toLowerCase().replace(/\.red$/, '.black');
  // The engine reads an effect's compiled shaders, not its source.
  if (normalized.startsWith('graphics/effect/') && normalized.endsWith('.fx')) {
    normalized = `graphics/effect.dx11/${normalized.slice('graphics/effect/'.length, -3)}.sm_depth`;
  }
  return normalized;
}

// --- Resource access --------------------------------------------------------

let resfiles = {};
let resfilesPath = '';
const usedObjects = new Set();
const sizes = new Map();
const refsCache = new Map();

/** The resfile behind a resource path, or null when the mirror has none. */
async function resfileOf(path) {
  if (path in resfiles) return resfiles[path];
  const response = await request(RESOURCES + path, { redirect: 'manual' });
  const resfile = response.status >= 300 && response.status < 400 ? response.headers.get('x-carbon-resfile') : null;
  await response.body?.cancel();
  if (!resfile && response.status !== 404) throw new Error(`${path}: HTTP ${response.status}`);
  resfiles[path] = resfile;
  return resfile;
}

function processOf(path) {
  if (path.endsWith('.dds')) return (bytes) => capDds(bytes, TEXTURE_CAP);
  if (path.endsWith('.gr2')) return (bytes) => keepLod(bytes, MESH_LOD);
  return null;
}

function objectFile(path, resfile) {
  const name = resfile.replace('/', '_');
  return join(OBJECTS, processOf(path) ? `${name}.${PROCESS_VERSION}` : name);
}

/** Makes sure the processed file is cached; returns its cache path, or null. */
async function ensure(path) {
  const resfile = await resfileOf(path);
  if (!resfile) return null;
  const file = objectFile(path, resfile);
  usedObjects.add(file);
  if (!existsSync(file)) {
    const response = await request(`${MIRROR}/resfiles/${resfile}.gz`);
    if (!response.ok) throw new Error(`${path} (${resfile}): HTTP ${response.status}`);
    let bytes = gunzipIfNeeded(new Uint8Array(await response.arrayBuffer()));
    const process = processOf(path);
    if (process) bytes = await process(bytes);
    writeFileSync(file, bytes);
  }
  sizes.set(path, statSync(file).size);
  return file;
}

/** Paths a file names; only .black files name others. */
async function refsOf(path) {
  let refs = refsCache.get(path);
  if (!refs) {
    refs = (async () => {
      const file = await ensure(path);
      if (!file || !path.endsWith('.black')) return file ? [] : null;
      const text = readFileSync(file).toString('latin1');
      const found = new Set([...text.matchAll(REFERENCE)].map((match) => normalize(match[0])));
      // generic.black names every shader; the records name the ones they use.
      if (path !== SOF_GENERIC && path.startsWith('dx9/model/spaceobjectfactory/')) {
        for (const [name] of text.replace(REFERENCE, '').matchAll(SOF_SHADER_NAME)) {
          const base = name.toLowerCase().slice(0, -3);
          const slash = base.lastIndexOf('/') + 1;
          found.add(`${SOF_SHADERS}${base}.sm_depth`);
          found.add(`${SOF_SHADERS}${base.slice(0, slash)}skinned_${base.slice(slash)}.sm_depth`);
        }
      }
      return [...found].filter((ref) => !EXCLUDED.some((prefix) => ref.startsWith(prefix)));
    })();
    refsCache.set(path, refs);
  }
  return refs;
}

/** Every existing file reachable from the roots. */
async function closure(roots) {
  const seen = new Set();
  const found = new Set();
  let frontier = roots.map(normalize);
  while (frontier.length) {
    const next = [];
    const batch = frontier.filter((path) => !seen.has(path));
    batch.forEach((path) => seen.add(path));
    await eachLimited(batch, async (path) => {
      const refs = await refsOf(path);
      if (refs === null) return;
      found.add(path);
      for (const ref of refs) if (!seen.has(ref)) next.push(ref);
    });
    frontier = next;
  }
  return found;
}

async function listDirectory(directory) {
  const response = await request(RESOURCES + directory);
  if (!response.ok) throw new Error(`${directory}: HTTP ${response.status}`);
  const files = [];
  for (const child of (await response.json()).children ?? []) {
    const path = normalize(child.path);
    if (child.type === 'directory') files.push(...await listDirectory(`${path}/`));
    else files.push(path);
  }
  return files;
}

// --- Packing ----------------------------------------------------------------

/** Splits sorted paths into parts of at most PART_BYTES. */
function splitParts(paths) {
  const parts = [];
  let current = [];
  let bytes = 0;
  for (const path of [...paths].sort()) {
    const size = sizes.get(path);
    if (current.length && bytes + size > PART_BYTES) {
      parts.push(current);
      current = [];
      bytes = 0;
    }
    current.push(path);
    bytes += size;
  }
  if (current.length) parts.push(current);
  return parts;
}

/** Writes one bundle: 'SKB1', header length, JSON header, file bodies; gzip, chunked. */
function writeBundle(paths, files) {
  const entries = {};
  const bodies = [];
  let offset = 0;
  for (const path of paths) {
    const body = readFileSync(files.get(path));
    entries[path] = [offset, body.length];
    bodies.push(body);
    offset += body.length;
  }
  const header = Buffer.from(JSON.stringify({ entries }));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  const archive = gzipSync(Buffer.concat([Buffer.from('SKB1'), length, header, ...bodies]), { level: 9 });
  const name = createHash('sha256').update(archive).digest('hex').slice(0, 20);
  let chunks = 0;
  for (let start = 0; start < archive.length; start += CHUNK_BYTES, chunks++) {
    writeFileSync(join(OUT_DIR, `${name}.${chunks}`), archive.subarray(start, start + CHUNK_BYTES));
  }
  return { name, chunks, bytes: archive.length };
}

// --- Main -------------------------------------------------------------------

mkdirSync(OBJECTS, { recursive: true });
const build = await mirrorBuild();
resfilesPath = join(CACHE, `resfiles-${build}.json`);
if (existsSync(resfilesPath)) resfiles = JSON.parse(readFileSync(resfilesPath, 'utf8'));
console.log(`ship assets: EVE build ${build}`);

const types = await shipDnas();
const dnas = [...new Set(types.values())].sort();
console.log(`ship assets: ${types.size} ship types, ${dnas.length} hull DNAs`);

const commonRoots = [...COMMON_FILES];
for (const directory of COMMON_DIRECTORIES) commonRoots.push(...await listDirectory(directory));
const common = await closure(commonRoots);

const hullFiles = new Map();
let done = 0;
for (const dna of dnas) {
  const [hull, faction, race] = dna.split(':');
  const files = await closure([
    `dx9/model/spaceobjectfactory/hulls/${hull}.black`,
    `dx9/model/spaceobjectfactory/factions/${faction}.black`,
    `dx9/model/spaceobjectfactory/races/${race}.black`,
  ]);
  if (files.has(`dx9/model/spaceobjectfactory/hulls/${hull}.black`)) {
    hullFiles.set(dna, [...files].filter((path) => !common.has(path)));
  } else {
    console.warn(`ship assets: no hull for ${dna}`);
  }
  if (++done % 50 === 0) {
    console.log(`ship assets: walked ${done}/${dnas.length} hulls, ${sizes.size} files`);
    writeFileSync(resfilesPath, JSON.stringify(resfiles));
  }
}
writeFileSync(resfilesPath, JSON.stringify(resfiles));

const users = new Map();
for (const [dna, files] of hullFiles) {
  for (const path of files) {
    let set = users.get(path);
    if (!set) users.set(path, set = new Set());
    set.add(dna);
  }
}

// Shared files grouped by the exact set of hulls using them.
const sharedGroups = new Map();
for (const [path, set] of users) {
  if (set.size < 2) continue;
  const key = [...set].sort().join('|');
  if (!sharedGroups.has(key)) sharedGroups.set(key, []);
  sharedGroups.get(key).push(path);
}

const filesOf = new Map();
for (const path of [...common, ...users.keys()]) filesOf.set(path, await ensure(path));

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

// Local 2D renders keep even the loading/failed-3D fallback on this site.
mkdirSync(RENDERS, { recursive: true });
mkdirSync(join(OUT_DIR, 'renders'), { recursive: true });
let renderCount = 0;
await eachLimited([...types.keys()], async (typeID) => {
  const cached = join(RENDERS, `${typeID}.jpg`);
  if (!existsSync(cached)) {
    const response = await request(`${IMAGES}${typeID}/render?size=${RENDER_SIZE}`);
    if (!response.ok) {
      if (response.status !== 400 && response.status !== 404) throw new Error(`render ${typeID}: HTTP ${response.status}`);
      writeFileSync(cached, Buffer.alloc(0));
    } else {
      writeFileSync(cached, Buffer.from(await response.arrayBuffer()));
    }
  }
  writeFileSync(join(OUT_DIR, 'renders', `${typeID}.jpg`), readFileSync(cached));
  renderCount++;
});
console.log(`ship assets: ${renderCount} fallback renders`);

const bundles = [];
const bundleOf = new Map();
let totalBytes = 0;
function emit(paths) {
  for (const part of splitParts(paths)) {
    const written = writeBundle(part, filesOf);
    const index = bundles.push([written.name, written.chunks]) - 1;
    totalBytes += written.bytes;
    for (const path of part) bundleOf.set(path, index);
  }
}

emit(common);
const commonBundles = [...new Set([...common].map((path) => bundleOf.get(path)))];
for (const paths of sharedGroups.values()) emit(paths);
for (const [dna, files] of hullFiles) emit(files.filter((path) => users.get(path).size === 1));

const hulls = {};
for (const [dna, files] of hullFiles) hulls[dna] = [...new Set(files.map((path) => bundleOf.get(path)))].sort((a, b) => a - b);
const typeIndex = {};
for (const [typeID, dna] of types) if (hulls[dna]) typeIndex[typeID] = dna;

writeFileSync(INDEX, JSON.stringify({ build, bundles, common: commonBundles, hulls, types: typeIndex }));

// Drop cached files this build no longer uses.
for (const name of readdirSync(OBJECTS)) {
  const file = join(OBJECTS, name);
  if (!usedObjects.has(file)) rmSync(file);
}
for (const name of readdirSync(CACHE)) {
  if (name.startsWith('resfiles-') && join(CACHE, name) !== resfilesPath) rmSync(join(CACHE, name));
}

const fileCount = bundles.reduce((sum, [, chunks]) => sum + chunks, 0);
const bundleBytes = bundles.map(([name, chunks]) => {
  let bytes = 0;
  for (let chunk = 0; chunk < chunks; chunk++) bytes += statSync(join(OUT_DIR, `${name}.${chunk}`)).size;
  return bytes;
});
const perHull = Object.values(hulls).map((ids) => ids.reduce((sum, id) => sum + bundleBytes[id], 0)).sort((a, b) => a - b);
const mib = (bytes) => (bytes / 1048576).toFixed(1);
console.log(`ship assets: first view ${mib(commonBundles.reduce((sum, id) => sum + bundleBytes[id], 0))} MiB common, per hull median ${mib(perHull[perHull.length >> 1])} MiB, max ${mib(perHull.at(-1))} MiB`);
console.log(`ship assets: ${Object.keys(typeIndex).length} types, ${hullFiles.size} hulls, ${filesOf.size} resources -> ${bundles.length} bundles, ${fileCount} files, ${(totalBytes / 1048576).toFixed(1)} MiB`);
