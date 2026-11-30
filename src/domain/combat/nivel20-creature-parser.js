// Pure parser for Nivel20 D&D 2024 / 5e bestiary list and creature pages (zero DOM)

const ENTITY_MAP = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú',
  ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü', mdash: '—', ndash: '–', laquo: '«', raquo: '»', times: '×'
};

function decodeEntities(str) {
  return String(str || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&([a-zA-Z]+);/g, (m, k) => ENTITY_MAP[k] ?? m);
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function htmlToLines(html) {
  const cleaned = String(html || '')
    .replace(/<(?:script|style|noscript)[\s\S]*?<\/(?:script|style|noscript)>/gi, ' ')
    .replace(/<\/?(?:p|div|li|tr|h[1-6]|br|section|article|header|dt|dd|hr)[^>]*>/gi, '\n')
    .replace(/<\/?(?:td|th)[^>]*>/gi, ' | ')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(cleaned).split(/\r?\n/).map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
}

export function parseNivel20CreatureListHtml(html, currentPage = 1) {
  const items = [];
  const seen = new Set();
  const re = /<a[^>]+href=["'](\/games\/dnd-(?:2024|5)\/creatures\/[^"'?#/]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const path = m[1];
    if (seen.has(path)) continue;
    const cols = [...m[2].matchAll(/<div[^>]+class=['"][^'"]*col-[^'"]*['"][^>]*>([\s\S]*?)<\/div>/gi)]
      .map(c => stripTags(c[1])).filter(Boolean);
    const cr = cols.length >= 2 ? cols[0] : '';
    const name = cols.length >= 2 ? cols[1] : stripTags(m[2]);
    const type = cols.length >= 3 ? cols[2] : '';
    if (!name || name.length > 65 || /^(listado|bestiario|crear|ver m)/i.test(name)) continue;
    seen.add(path);
    items.push({ slug: path.split('/').pop(), url: `https://nivel20.com${path}`, name, cr: /^[\d/]+$/.test(cr) ? cr : '', type });
  }
  const pageNums = [...html.matchAll(/[?&]page=(\d+)/g)].map(x => parseInt(x[1], 10)).filter(n => n > 0);
  const totalPages = Math.max(currentPage, pageNums.length ? Math.max(...pageNums) : 1);
  return { ok: true, items, page: currentPage, totalPages };
}

function formatAbility(score) {
  const n = Math.max(1, Math.min(30, Math.round(score)));
  const mod = Math.floor((n - 10) / 2);
  return `${n} (${mod >= 0 ? '+' : ''}${mod})`;
}

function parseAbilities(lines, text) {
  const stats = {};
  const keys = ['Fue', 'Des', 'Con', 'Int', 'Sab', 'Car'];
  const tableIdx = lines.findIndex((l, i) => /^\|\s*Fue\s*\|$/i.test(l) && /^\|\s*Des\s*\|$/i.test(lines[i + 1] || ''));
  if (tableIdx >= 0) {
    const vals = [];
    for (let i = tableIdx + 6; i < Math.min(lines.length, tableIdx + 20) && vals.length < 6; i += 1) {
      const vm = lines[i].match(/\|\s*(\d{1,2})\s*\([+-]?\d+\)\s*\|/);
      if (vm) vals.push(parseInt(vm[1], 10));
    }
    if (vals.length === 6) { keys.forEach((k, idx) => { stats[k] = formatAbility(vals[idx]); }); return stats; }
  }
  const pairs = [
    ['Fue', 'FUE|Fuerza|STR'], ['Des', 'DES|Destreza|DEX'], ['Con', 'CON|Constituci[oó]n'],
    ['Int', 'INT|Inteligencia'], ['Sab', 'SAB|Sabidur[ií]a|WIS'], ['Car', 'CAR|Carisma|CHA']
  ];
  for (const [key, pat] of pairs) {
    const m = text.match(new RegExp(`\\b(?:${pat})\\b\\s*[:|]?\\s*(\\d{1,2})\\s*(?:\\([+-]?\\d+\\)|[+-]\\d+)?`, 'i'));
    if (m) { const sc = parseInt(m[1], 10); if (sc >= 1 && sc <= 30) stats[key] = formatAbility(sc); }
  }
  return stats;
}

function parseSize(text) {
  const m = text.match(/\b(Bestia|Humanoide|Monstruosidad|No muerto|No-muerto|Muerto viviente|Drag[oó]n|Gigante|Infernal|Celestial|Fe[eé]rico|Elemental|Constructo|Cieno|Planta|Aberraci[oó]n|Enjambre[^\n,]*)\s+(Diminut[oa]|Peque[ñn][oa]|Median[oa]|Grande|Enorme|Gargantuesc[oa])\b/i);
  const norm = (m?.[2] || text.match(/\b(Diminut[oa]|Peque[ñn][oa]|Median[oa]|Grande|Enorme|Gargantuesc[oa])\b/i)?.[1] || 'Mediano').toLowerCase();
  const size = norm.startsWith('dim') ? 'Diminuto' : norm.startsWith('peq') ? 'Pequeño'
    : norm.startsWith('gra') ? 'Grande' : norm.startsWith('eno') ? 'Enorme' : norm.startsWith('gar') ? 'Gargantuesco' : 'Mediano';
  const tokenSize = size === 'Gargantuesco' ? 4 : size === 'Enorme' ? 3 : size === 'Grande' ? 2 : 1;
  return { size, tokenSize, species: m ? `${m[1]} ${m[2]}` : 'Adversario' };
}

function parseAttacks(lines) {
  const weapons = [];
  const seen = new Set();
  for (let i = 0; i < lines.length; i += 1) {
    const chunk = lines[i] + (lines[i + 1] && !/^[A-ZÁÉÍÓÚÑ][^.:]{1,35}\./.test(lines[i + 1]) ? ` ${lines[i + 1]}` : '');
    const atkMatch = chunk.match(/(?:Tirada de ataque|Ataque(?: con arma| de conjuro)?)\s+(cuerpo a cuerpo|a distancia|cuerpo a cuerpo o a distancia)\s*:?\s*([+-]?\d{1,2})/i);
    if (!atkMatch) continue;
    const isRanged = /distancia/i.test(atkMatch[1]);
    const isMelee = /cuerpo a cuerpo/i.test(atkMatch[1]);
    const attack = parseInt(atkMatch[2], 10);
    const dmgMatch = chunk.match(/(?:Acierto|Impacto)\s*:?\s*(?:\d+\s*\(\s*)?(\d+d\d+(?:\s*[+-]\s*\d+)?)/i) || chunk.match(/\b(\d+d\d+(?:\s*[+-]\s*\d+)?)\b/i);
    const damage = dmgMatch ? dmgMatch[1].replace(/\s+/g, '') : '1d6+2';
    const typeMatch = chunk.match(/de da[ñn]o\s+(perforante|cortante|contundente|fuego|fr[ií]o|veneno|[aá]cido|rel[aá]mpago|trueno|necr[oó]tico|radiante|ps[ií]quico|fuerza)/i);
    const rangeM = chunk.match(/alcance(?:\s+de)?\s*(\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+(?:[.,]\d+)?))?\s*(m\b|metros|pies|ft)/i);
    const factor = rangeM && /pies|ft/i.test(rangeM[3]) ? 0.3 : 1;
    const r1 = rangeM ? Math.round(parseFloat(rangeM[1].replace(',', '.')) * factor * 10) / 10 : (isRanged ? 18 : 1.5);
    const r2 = rangeM?.[2] ? Math.round(parseFloat(rangeM[2].replace(',', '.')) * factor * 10) / 10 : 0;

    const beforeAtk = chunk.slice(0, atkMatch.index).replace(/[:.\s|]+$/, '').trim();
    const nameCand = beforeAtk.split('|').pop().trim().replace(/^[•·\-*]\s*/, '');
    const name = (nameCand && nameCand.length <= 42) ? nameCand : (weapons.length ? `Ataque ${weapons.length + 1}` : 'Ataque principal');
    if (seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());

    const w = { name, attack, damage, type: (typeMatch?.[1] || 'daño').toLowerCase(), equipped: true };
    if (isRanged && !isMelee) { w.range = true; w.normalRange = r1; w.longRange = r2 || r1 * 3; }
    else if (isRanged && isMelee) { w.reach = 1.5; w.normalRange = r1; w.longRange = r2 || r1 * 3; w.tags = ['Arrojadiza']; }
    else { w.reach = r1 || 1.5; }
    weapons.push(w);
  }
  return weapons;
}

function parseTraits(lines) {
  const idx = lines.findIndex(l => /^Atributos$/i.test(l));
  if (idx < 0) return [];
  const traits = [];
  for (let i = idx + 1; i < Math.min(lines.length, idx + 14); i += 1) {
    if (/^(Acciones|Reacciones|Acciones adicionales|Compartir)$/i.test(lines[i])) break;
    const tm = lines[i].match(/^([A-ZÁÉÍÓÚÑ][^.:]{2,42})\s*\.\s*(.{10,})/);
    if (tm) traits.push(tm[1].trim());
  }
  return traits;
}

function extractName(html, lines, sourceUrl) {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const h1Clean = h1 ? stripTags(h1) : '';
  if (h1Clean && h1Clean.length >= 2 && h1Clean.length <= 60 && !/nivel20/i.test(h1Clean)) return h1Clean;
  const titlePart = decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').split(/[|—\-]/)[0].trim();
  if (titlePart && !/nivel20/i.test(titlePart)) return titlePart;
  const slug = String(sourceUrl || '').split('/').filter(Boolean).pop() || '';
  return slug ? slug.replace(/[-_]+/g, ' ').replace(/^\w/, c => c.toUpperCase()) : (lines[0]?.slice(0, 40) || 'Adversario');
}

export function parseNivel20CreatureHtml(html, sourceUrl = '') {
  const lines = htmlToLines(html);
  const text = lines.join('\n');
  const name = extractName(html, lines, sourceUrl);
  const acMatch = text.match(/(?:Clase de [Aa]rmadura|CA)\s*(?:\(CA\))?\s*[:|]?\s*(\d{1,2})/i);
  const hpMatch = text.match(/(?:Puntos de [Gg]olpe|PG)\s*[:|]?\s*(\d{1,4})/i);
  const initMatch = text.match(/Iniciativa\s*[:|]?\s*([+-]?\d{1,2})/i);
  const spdM = text.match(/Velocidad\s*[:|]?\s*(\d+(?:[.,]\d+)?)\s*(?:m\b|metros)/i);
  const spdFt = text.match(/Velocidad\s*[:|]?\s*(\d+)\s*(?:pies|ft)/i);
  const dvM = text.match(/Visi[oó]n en la oscuridad\s*(?:de)?\s*(\d+(?:[.,]\d+)?)\s*(?:m\b|metros)/i);
  const dvFt = text.match(/Visi[oó]n en la oscuridad\s*(?:de)?\s*(\d+)\s*(?:pies|ft)/i);
  const crMatch = text.match(/(?:Valor de [Dd]esaf[ií]o|VD|CR)\s*[:|]?\s*(\d+(?:\/\d+)?)/i);

  const stats = parseAbilities(lines, text);
  const dexMod = parseInt(stats.Des?.match(/\(([+-]?\d+)\)/)?.[1] || '0', 10);
  const { size, tokenSize, species } = parseSize(text);
  const weapons = parseAttacks(lines);
  const ac = acMatch ? parseInt(acMatch[1], 10) : null;
  const maxHp = hpMatch ? parseInt(hpMatch[1], 10) : null;
  if (ac === null && maxHp === null && !weapons.length) {
    return { ok: false, error: 'No se encontraron estadísticas de criatura en esa página de Nivel20.' };
  }

  return {
    ok: true,
    creature: {
      name, species, size, tokenSize, cr: crMatch?.[1] || '',
      className: crMatch?.[1] ? `${species} · VD ${crMatch[1]}` : species,
      ac: ac ?? 12, hp: maxHp ?? 15, maxHp: maxHp ?? 15,
      initiative: initMatch ? parseInt(initMatch[1], 10) : dexMod,
      speed: spdM ? parseFloat(spdM[1].replace(',', '.')) : spdFt ? Math.round(parseInt(spdFt[1], 10) * 0.3 * 10) / 10 : 9,
      darkvision: dvM ? parseFloat(dvM[1].replace(',', '.')) : dvFt ? Math.round(parseInt(dvFt[1], 10) * 0.3 * 10) / 10 : 0,
      stats: Object.keys(stats).length ? stats : null,
      features: parseTraits(lines),
      weapons: weapons.length ? weapons : [{ name: 'Ataque principal', attack: 4, damage: '1d6+2', type: 'daño', equipped: true }],
      avatar: '', sourceUrl
    }
  };
}
