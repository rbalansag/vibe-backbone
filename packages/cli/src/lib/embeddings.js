import fs from 'fs-extra';
import path from 'node:path';

function cosine(a, b) {
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa && bb ? dot / (Math.sqrt(aa) * Math.sqrt(bb)) : 0;
}

export async function embedTexts(texts, opts = {}) {
  const provider = opts.provider || 'none';
  if (provider === 'none' || provider === 'local') return { provider: 'none', vectors: [] };
  if (provider === 'ollama') {
    const base = opts.baseUrl || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    const model = opts.model || process.env.VIBEBACKBONE_EMBED_MODEL || 'nomic-embed-text';
    const vectors = [];
    for (const text of texts) {
      const res = await fetch(`${base}/api/embeddings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, prompt: text }) });
      if (!res.ok) throw new Error(`Ollama embeddings failed: ${res.status}`);
      const data = await res.json();
      vectors.push(data.embedding);
    }
    return { provider, model, vectors };
  }
  if (provider === 'openai-compatible') {
    const base = opts.baseUrl || process.env.VIBEBACKBONE_EMBED_BASE_URL;
    const model = opts.model || process.env.VIBEBACKBONE_EMBED_MODEL;
    const apiKey = opts.apiKey || process.env.VIBEBACKBONE_EMBED_API_KEY || process.env.OPENAI_API_KEY;
    if (!base || !model) throw new Error('Embeddings provider requires baseUrl and model.');
    const res = await fetch(`${base.replace(/\/$/, '')}/embeddings`, { method: 'POST', headers: { 'content-type': 'application/json', ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}) }, body: JSON.stringify({ model, input: texts }) });
    if (!res.ok) throw new Error(`Embeddings failed: ${res.status}`);
    const data = await res.json();
    const vectors = (data.data || []).map(x => x.embedding);
    return { provider, model, vectors };
  }
  throw new Error(`Unknown embeddings provider: ${provider}`);
}

export function scoreEmbedding(queryVec, docVec) {
  if (!queryVec || !docVec) return 0;
  return cosine(queryVec, docVec);
}
