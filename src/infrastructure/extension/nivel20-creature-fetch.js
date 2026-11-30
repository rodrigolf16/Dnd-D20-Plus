import {
  parseNivel20CreatureHtml,
  parseNivel20CreatureListHtml
} from '../../domain/combat/nivel20-creature-parser.js';

const NIVEL20_CREATURE_BASE = 'https://nivel20.com/games/dnd-2024/creatures';
const listCache = new Map();
const creatureCache = new Map();

export function normalizeNivel20CreatureUrl(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      return /(^|\.)nivel20\.com$/i.test(u.hostname) ? u.href : '';
    } catch {
      return '';
    }
  }
  const slug = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `${NIVEL20_CREATURE_BASE}/${slug}` : '';
}

async function fetchHtmlViaExtensionOrDirect(url) {
  try {
    const res = await fetch(url, { credentials: 'omit' });
    if (res.ok) return { ok: true, html: await res.text(), finalUrl: res.url || url };
    if (res.status === 404) return { ok: false, error: 'Criatura no encontrada en Nivel20 (404).' };
  } catch {
    // Fallback to MV3 background worker
  }

  if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
    return new Promise(resolve => {
      chrome.runtime.sendMessage({ type: 'RONDA_FETCH_NIVEL20_URL', url }, resp => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message || 'No se pudo conectar con la extensión' });
          return;
        }
        resolve(resp || { ok: false, error: 'Sin respuesta al consultar Nivel20' });
      });
    });
  }
  return { ok: false, error: 'Abrí Ronda DM desde la extensión de Chrome para consultar el bestiario de nivel20.com.' };
}

export async function searchNivel20Bestiary({ q = '', category = '', page = 1 } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (category) params.set('category', category);
  if (page > 1) params.set('page', String(page));
  const qs = params.toString();
  const url = qs ? `${NIVEL20_CREATURE_BASE}?${qs}` : NIVEL20_CREATURE_BASE;

  if (listCache.has(url)) return listCache.get(url);
  const fetched = await fetchHtmlViaExtensionOrDirect(url);
  if (!fetched.ok) return fetched;
  const parsed = parseNivel20CreatureListHtml(fetched.html, page);
  if (parsed.ok) listCache.set(url, parsed);
  return parsed;
}

export async function fetchNivel20Creature(rawUrlOrName) {
  const url = normalizeNivel20CreatureUrl(rawUrlOrName);
  if (!url) {
    return { ok: false, error: 'Ingresá un enlace válido de nivel20.com o elegí una criatura del listado.' };
  }
  if (creatureCache.has(url)) return creatureCache.get(url);
  const fetched = await fetchHtmlViaExtensionOrDirect(url);
  if (!fetched.ok) return fetched;
  const parsed = parseNivel20CreatureHtml(fetched.html, fetched.finalUrl || url);
  if (parsed.ok) creatureCache.set(url, parsed);
  return parsed;
}
