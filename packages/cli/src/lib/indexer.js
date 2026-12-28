import path from 'node:path';
import fs from 'fs-extra';
import crypto from 'node:crypto';
import { ensureVbDir, vbPath, writeJsonFile, readJsonFile, writeStatus } from './project-state.js';
import { embedTexts } from './embeddings.js';

const IGNORE_DIRS = new Set(['node_modules', '.git', '.vibe-backbone', 'dist', 'build', '.next', '.nuxt', '.venv', 'venv', '__pycache__', '.expo', 'android/build', 'ios/build']);
const TEXT_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.go', '.rs', '.swift', '.kt', '.kts', '.dart', '.gd', '.cs', '.vue', '.html', '.css', '.scss', '.md', '.json', '.yaml', '.yml', '.toml', '.c', '.h', '.cpp', '.hpp', '.cc', '.hh', '.v', '.sv', '.asm', '.s', '.ld']);

function rel(cwd, file) { return path.relative(cwd, file).split(path.sep).join('/'); }

async function walk(dir, out) {
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (IGNORE_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walk(full, out);
    else out.push(full);
  }
}

function extractSymbols(text, file) {
  const symbols = [];
  const add = (kind, name, line) => { if (name && name.length < 120) symbols.push({ kind, name, file, line }); };
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m;
    if ((m = line.match(/\b(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)/))) add('function', m[1], i + 1);
    if ((m = line.match(/\b(?:export\s+)?class\s+([A-Za-z0-9_$]+)/))) add('class', m[1], i + 1);
    if ((m = line.match(/\b(?:export\s+)?const\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?\(/))) add('const-fn', m[1], i + 1);
    if ((m = line.match(/\bdef\s+([A-Za-z0-9_]+)/))) add('function', m[1], i + 1);
    if ((m = line.match(/\bfunc\s+([A-Za-z0-9_]+)/))) add('function', m[1], i + 1);
    if ((m = line.match(/\bfn\s+([A-Za-z0-9_]+)/))) add('function', m[1], i + 1);
    if ((m = line.match(/\bstruct\s+([A-Za-z0-9_]+)/))) add('struct', m[1], i + 1);
    if ((m = line.match(/\bimpl(?:\s*<[^>]+>)?\s+([A-Za-z0-9_]+)/))) add('impl', m[1], i + 1);
    if ((m = line.match(/\bmodule\s+([A-Za-z0-9_]+)/))) add('module', m[1], i + 1);
    if ((m = line.match(/^\s*(?:[A-Za-z_][A-Za-z0-9_:\*\s]+)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\([^;]*\)\s*\{/))) { if (!['if','for','while','switch','catch'].includes(m[1])) add('function', m[1], i + 1); }
    if ((m = line.match(/\b(?:@app|@router)\.(get|post|put|patch|delete)\((['"])([^'"]+)\2/))) add('route', `${m[1].toUpperCase()} ${m[3]}`, i + 1);
    if ((m = line.match(/\b(?:app|router)\.(get|post|put|patch|delete)\((['"])([^'"]+)\2/))) add('route', `${m[1].toUpperCase()} ${m[3]}`, i + 1);
  }
  return symbols.slice(0, 200);
}

function detectRoute(file) {
  const f = file.toLowerCase();
  if (f.includes('/app/') && /page\.(tsx|ts|jsx|js|vue)$/.test(f)) return { kind: 'page', path: file };
  if (f.includes('/pages/') && /\.(tsx|ts|jsx|js|vue)$/.test(f)) return { kind: 'page', path: file };
  if (f.includes('router') || f.includes('routes')) return { kind: 'router', path: file };
  if (f.endsWith('main.py') || f.endsWith('main.ts') || f.endsWith('main.go') || f.endsWith('main.rs')) return { kind: 'entry', path: file };
  return null;
}

function featureFromPath(file) {
  const parts = file.split('/');
  const i = parts.findIndex((p) => ['features', 'modules', 'domain'].includes(p));
  if (i >= 0 && parts[i + 1]) return parts[i + 1];
  return null;
}

function hashText(text) {
  return crypto.createHash('sha1').update(text).digest('hex');
}

export async function buildIndex(cwd, { incremental = true, embeddingsProvider = 'none' } = {}) {
  await ensureVbDir(cwd);
  const prev = incremental ? await loadIndex(cwd) : null;
  const prevByPath = new Map((prev?.files || []).map((f) => [f.path, f]));
  const files = [];
  await walk(cwd, files);
  const records = [];
  const symbols = [];
  const routes = [];
  let reused = 0;
  const toEmbed = [];
  for (const full of files) {
    const r = rel(cwd, full);
    const ext = path.extname(r).toLowerCase();
    if (!TEXT_EXTS.has(ext) && !r.endsWith('Dockerfile') && !r.endsWith('Makefile') && !r.endsWith('CMakeLists.txt')) continue;
    let stat;
    try { stat = await fs.stat(full); } catch { continue; }
    if (stat.size > 300_000) continue;
    const prevFile = prevByPath.get(r);
    if (prevFile && prevFile.mtimeMs === stat.mtimeMs && prevFile.bytes === stat.size) {
      records.push(prevFile);
      const cachedSyms = (prev?.symbols || []).filter((s) => s.file === r);
      symbols.push(...cachedSyms);
      const cachedRoutes = (prev?.routes || []).filter((x) => x.path === r);
      routes.push(...cachedRoutes);
      reused++;
      continue;
    }
    let text = '';
    try { text = await fs.readFile(full, 'utf8'); } catch { continue; }
    const feature = featureFromPath(r);
    const route = detectRoute(r);
    if (route) routes.push({ ...route, feature });
    const syms = extractSymbols(text, r);
    symbols.push(...syms);
    const rec = {
      path: r,
      ext,
      feature,
      bytes: stat.size,
      mtimeMs: stat.mtimeMs,
      hash: hashText(text),
      symbols: syms.slice(0, 20).map((s) => s.name),
      top: text.slice(0, 300).replace(/\s+/g, ' ').trim(),
      vec: vectorize([r, feature || '', syms.map(x=>x.name).join(' '), text.slice(0, 4000)].join(' ')),
    };
    if (prevFile && prevFile.hash === rec.hash && prevFile.embedding) rec.embedding = prevFile.embedding;
    records.push(rec);
    if (embeddingsProvider && embeddingsProvider !== 'none' && !rec.embedding) {
      toEmbed.push({ rec, text: [r, feature || '', syms.map(x=>x.name).join(' '), rec.top].join(' ').slice(0, 8000) });
    }
  }
  if (embeddingsProvider && embeddingsProvider !== 'none' && toEmbed.length) {
    try {
      const out = await embedTexts(toEmbed.map(x => x.text), { provider: embeddingsProvider });
      if (out.vectors?.length === toEmbed.length) {
        toEmbed.forEach((x, i) => { x.rec.embedding = out.vectors[i]; });
      }
    } catch (e) {
      // keep local index usable; embeddings are optional
      for (const x of toEmbed) x.rec.embeddingError = String(e.message || e);
    }
  }
  // keep deterministic order
  records.sort((a,b)=>a.path.localeCompare(b.path));
  const index = {
    version: 1,
    generatedAt: new Date().toISOString(),
    root: cwd,
    incremental,
    embeddingsProvider,
    counts: { files: records.length, symbols: symbols.length, routes: routes.length, reused },
    files: records,
    symbols,
    routes,
  };
  await writeJsonFile(vbPath(cwd, 'index', 'index.json'), index);
  await writeStatus(cwd, { index: { generatedAt: index.generatedAt, ...index.counts } });
  return index;
}

export async function loadIndex(cwd) {
  return await readJsonFile(vbPath(cwd, 'index', 'index.json'));
}

function splitTokens(s) {
  return String(s).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9_]+/).filter((t) => t.length > 1 && t.length < 40);
}
function vectorize(text) {
  const vec = Object.create(null);
  for (const t of splitTokens(text)) vec[t] = (vec[t] || 0) + 1;
  return vec;
}
function cosine(a, b) {
  let dot = 0, aa = 0, bb = 0;
  for (const k in a) { aa += a[k] * a[k]; if (b[k]) dot += a[k] * b[k]; }
  for (const k in b) bb += b[k] * b[k];
  if (!aa || !bb) return 0;
  return dot / (Math.sqrt(aa) * Math.sqrt(bb));
}
function scoreText(hay, needles) {
  let score = 0;
  const hayTokens = new Set(splitTokens(hay));
  for (const n of needles) {
    if (!n) continue;
    if (hay === n) score += 8;
    else if (hay.includes(`/${n}`) || hay.includes(`${n}/`)) score += 5;
    else if (hay.includes(n)) score += 3;
    if (hayTokens.has(n)) score += 2;
  }
  return score;
}

export async function queryIndex(cwd, question, limit = 8, opts = {}) {
  const index = await loadIndex(cwd);
  if (!index) return { error: 'Index not found. Run: vb index', matches: [] };
  const needles = splitTokens(question);
  const qVec = vectorize(question);
  let queryEmbedding = null;
  const provider = opts.embeddingsProvider || process.env.VIBEBACKBONE_EMBEDDINGS || 'none';
  if (provider && provider !== 'none') {
    try { const out = await embedTexts([question], { provider }); queryEmbedding = out.vectors?.[0] || null; } catch {}
  }
  const scored = [];
  for (const f of index.files) {
    const hay = `${f.path} ${f.feature || ''} ${(f.symbols || []).join(' ')} ${f.top || ''}`.toLowerCase();
    let score = scoreText(hay, needles);
    if (f.vec) score += cosine(qVec, f.vec) * 4;
    if (queryEmbedding && f.embedding) score += cosine(queryEmbedding, f.embedding) * 8;
    if (f.path.includes('route') || f.path.includes('page') || f.path.includes('main')) score += 0.2;
    if (score > 0) scored.push({ path: f.path, feature: f.feature, score: Number(score.toFixed(3)), reason: `matched: ${needles.filter((n) => hay.includes(n)).slice(0, 5).join(', ') || (queryEmbedding && f.embedding ? 'embedding' : 'semantic')}` });
  }
  for (const s of index.symbols || []) {
    const hay = `${s.name} ${s.file} ${s.kind}`.toLowerCase();
    const score = scoreText(hay, needles) + cosine(qVec, vectorize(`${s.name} ${s.kind} ${s.file}`)) * 2;
    if (score > 0) scored.push({ path: s.file, feature: featureFromPath(s.file), score: Number((score + 1).toFixed(3)), reason: `${s.kind} ${s.name}` , symbol: s.name, line: s.line });
  }
  const byPath = new Map();
  for (const m of scored) {
    const prev = byPath.get(m.path);
    if (!prev || m.score > prev.score) byPath.set(m.path, m);
  }
  const matches = [...byPath.values()].sort((a, b) => b.score - a.score).slice(0, limit);
  return { query: question, generatedAt: index.generatedAt, matches, counts: index.counts };
}
