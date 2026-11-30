import { formatMeters } from '../../domain/shared/formatters.js';
import { getLevel } from '../../domain/combat/combatant-stats.js';
import { googleImagesUrl } from '../../infrastructure/browser/enemy-image-search.js';
import { readImageFileAsDataUrl, readJsonFile } from '../../infrastructure/browser/file-io.js';
import { byId, emitToast, getState, viewed } from '../../application/store/encounter-store.js';
import {
  createEnemies,
  parseSpeedValue,
  removeCombatant,
  updateCombatantFromForm
} from '../../application/use-cases/combatant-crud.js';
import { importCharacterJsonData } from '../../application/use-cases/encounter-io.js';
import { $, closeDialog, openDialog } from '../shared/dom.js';
import {
  getPendingNivel20Extra,
  loadBestiaryPage,
  resetPendingNivel20Extra,
  wireEnemyNivel20Import
} from './enemy-nivel20-import.js';

const STAT_KEYS = ['Fue', 'Des', 'Con', 'Int', 'Sab', 'Car'];

let pendingEnemyUploadDataUrl = '';
let pendingEditAvatarDataUrl = '';
let pendingEnemyStagePt = null;
let editingCombatantId = null;

function parseStatScore(raw) {
  const m = String(raw ?? '').match(/\d+/);
  return m ? parseInt(m[0], 10) : '';
}

function formatStatEntry(score) {
  const n = Math.max(1, Math.min(30, Math.round(score)));
  const mod = Math.floor((n - 10) / 2);
  return `${n} (${mod >= 0 ? '+' : ''}${mod})`;
}

export function openAddEnemyDialog(opts = {}) {
  pendingEnemyUploadDataUrl = '';
  pendingEnemyStagePt = opts?.stagePt || null;
  resetPendingNivel20Extra();
  $('#enemyName').value = '';
  $('#enemyCount').value = '1';
  $('#enemyInitRoll').value = '';
  $('#enemyInit').value = '1';
  $('#enemyHp').value = '25/25';
  $('#enemyAc').value = '15';
  $('#enemySpeed').value = '9 m';
  $('#enemyAtk').value = '5';
  $('#enemyDmg').value = '1d8+3';
  $('#enemyImageUrl').value = '';
  const stageChk = $('#enemyStageCheck');
  if (stageChk) stageChk.checked = opts?.stageInReserve !== undefined ? Boolean(opts.stageInReserve) : true;
  const opt = $('#combatantDialog details');
  if (opt) opt.open = false;
  openDialog($('#combatantDialog'), { focusSelector: '#enemyNivel20Url' });
  loadBestiaryPage(1);
}

export function openEditCombatantDialog(targetId = null, { openStats = false } = {}) {
  const c = (targetId ? byId(targetId) : null) || viewed();
  if (!c) return;
  editingCombatantId = c.id;
  pendingEditAvatarDataUrl = '';
  $('#nameInput').value = c.name;
  $('#levelInput').value = getLevel(c);
  $('#classInput').value = c.className || '';
  $('#hpInput').value = `${c.hp}/${c.maxHp}`;
  $('#acInput').value = c.ac ?? 10;
  $('#speedInput').value = `${formatMeters(c.speed)} m`;
  $('#initModInput').value = c.initiative ?? 0;
  $('#avatarUrlInput').value = c.avatar && !c.avatar.startsWith('data:') ? c.avatar : '';

  STAT_KEYS.forEach(k => { const el = $(`#editStat${k}`); if (el) el.value = parseStatScore(c.stats?.[k]); });
  const w0 = c.weapons?.[0];
  if ($('#editAtkName')) $('#editAtkName').value = w0?.name || '';
  if ($('#editAtkBonus')) $('#editAtkBonus').value = w0?.attack ?? '';
  if ($('#editAtkDmg')) $('#editAtkDmg').value = w0?.damage || '';
  const tok = getState().map?.tokens?.[c.id];
  if ($('#editDarkvision')) $('#editDarkvision').value = tok?.darkvision ?? 0;
  if ($('#editStatsDetails')) $('#editStatsDetails').open = Boolean(openStats || c.type === 'enemy');
  if ($('#editAvatarDetails')) $('#editAvatarDetails').open = false;
  openDialog($('#editDialog'), { focusSelector: '#nameInput' });
}

export function wireCombatantModalsEvents() {
  wireEnemyNivel20Import();
  $('#addCombatant').addEventListener('click', openAddEnemyDialog);
  $('#addTarget').addEventListener('click', openAddEnemyDialog);
  $('#mapAddEnemySideBtn')?.addEventListener('click', openAddEnemyDialog);

  $('#uploadEnemyImgBtn').addEventListener('click', () => $('#enemyImageFile').click());
  $('#enemyImageFile').addEventListener('change', e => {
    readImageFileAsDataUrl(e.target.files[0], url => {
      pendingEnemyUploadDataUrl = url;
      $('#enemyImageUrl').value = '(Imagen local cargada)';
      emitToast('Imagen cargada');
    });
    e.target.value = '';
  });
  $('#searchEnemyGoogleBtn').addEventListener('click', () => window.open(googleImagesUrl($('#enemyName').value.trim() || 'dnd monster'), '_blank', 'noopener,noreferrer'));

  $('#saveEnemy').addEventListener('click', () => {
    const hpParts = $('#enemyHp').value.split('/').map(x => parseInt(x, 10));
    const maxHp = Math.max(1, hpParts[1] || hpParts[0] || 25);
    const hp = Math.max(0, Math.min(maxHp, Number.isFinite(hpParts[0]) ? hpParts[0] : maxHp));
    const initRollRaw = $('#enemyInitRoll').value.trim();
    const urlInput = $('#enemyImageUrl').value.trim();
    createEnemies({
      ...(getPendingNivel20Extra() || {}),
      stagePt: pendingEnemyStagePt,
      rawName: $('#enemyName').value.trim(),
      count: Math.max(1, Math.min(20, parseInt($('#enemyCount')?.value, 10) || 1)),
      stageInReserve: $('#enemyStageCheck') ? $('#enemyStageCheck').checked : true,
      hp, maxHp,
      initMod: parseInt($('#enemyInit').value, 10) || 0,
      initRoll: initRollRaw !== '' && Number.isFinite(Number(initRollRaw)) ? Number(initRollRaw) : null,
      avatar: pendingEnemyUploadDataUrl || (urlInput && urlInput !== '(Imagen local cargada)' ? urlInput : ''),
      ac: Math.max(1, parseInt($('#enemyAc').value, 10) || 12),
      speed: parseSpeedValue($('#enemySpeed').value, 9),
      atk: parseInt($('#enemyAtk').value, 10) || 4,
      dmg: $('#enemyDmg').value.trim() || '1d8+2'
    });
    closeDialog($('#combatantDialog'));
  });

  $('#editCharacter').addEventListener('click', () => openEditCombatantDialog(null, { openStats: false }));

  $('#uploadAvatarBtn').addEventListener('click', () => $('#avatarFileInput').click());
  $('#avatarFileInput').addEventListener('change', e => {
    readImageFileAsDataUrl(e.target.files[0], url => {
      pendingEditAvatarDataUrl = url;
      $('#avatarUrlInput').value = '(Imagen local cargada)';
      emitToast('Imagen lista');
    });
    e.target.value = '';
  });
  $('#searchGoogleEditBtn').addEventListener('click', () => {
    window.open(googleImagesUrl($('#nameInput').value.trim() || viewed().name), '_blank', 'noopener,noreferrer');
  });

  $('#saveCharacter').addEventListener('click', () => {
    const c = (editingCombatantId ? byId(editingCombatantId) : null) || viewed();
    if (!c) return;
    const hpParts = $('#hpInput').value.split('/').map(x => parseInt(x, 10));
    const maxHp = Math.max(1, hpParts[1] || hpParts[0] || c.maxHp || 1);
    const hp = Math.max(0, Math.min(maxHp, Number.isFinite(hpParts[0]) ? hpParts[0] : c.hp));
    const avatarRaw = $('#avatarUrlInput').value.trim();

    const stats = {};
    STAT_KEYS.forEach(k => {
      const val = parseInt($(`#editStat${k}`)?.value, 10);
      if (Number.isFinite(val) && val >= 1 && val <= 30) stats[k] = formatStatEntry(val);
    });
    const atkBonusRaw = $('#editAtkBonus')?.value?.trim();
    const dvRaw = $('#editDarkvision')?.value?.trim();

    updateCombatantFromForm({
      id: c.id,
      name: $('#nameInput').value.trim(),
      level: parseInt($('#levelInput').value, 10) || 1,
      className: $('#classInput').value.trim(),
      hp,
      maxHp,
      ac: parseInt($('#acInput').value, 10) || 10,
      speed: $('#speedInput').value,
      initiative: parseInt($('#initModInput').value, 10) || 0,
      avatar: pendingEditAvatarDataUrl || (avatarRaw && avatarRaw !== '(Imagen local cargada)' ? avatarRaw : ''),
      stats,
      atkName: $('#editAtkName')?.value?.trim() || '',
      atkBonus: atkBonusRaw !== '' && Number.isFinite(Number(atkBonusRaw)) ? Number(atkBonusRaw) : NaN,
      atkDmg: $('#editAtkDmg')?.value?.trim() || '',
      darkvision: dvRaw !== '' && Number.isFinite(Number(dvRaw)) ? Number(dvRaw) : NaN
    });
    closeDialog($('#editDialog'));
  });

  $('#deleteCharacterBtn')?.addEventListener('click', () => {
    const c = (editingCombatantId ? byId(editingCombatantId) : null) || viewed();
    if (c && removeCombatant(c.id, msg => confirm(msg))) closeDialog($('#editDialog'));
  });

  $('#jsonImport').addEventListener('click', () => $('#fileInput').click());
  $('#manualEntry').addEventListener('click', () => { closeDialog($('#tableHubDialog')); openEditCombatantDialog(); });
  $('#fileInput').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = await readJsonFile(file);
      importCharacterJsonData(data, $('#importModeSelect').value);
      closeDialog($('#tableHubDialog'));
    } catch {
      emitToast('No se pudo leer ese archivo JSON');
    }
    e.target.value = '';
  });
}
