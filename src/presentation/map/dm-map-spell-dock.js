import { formatMeters } from '../../domain/shared/formatters.js';
import { analyzeDiceExpressions } from '../../domain/dice/dice-analyzer.js';
import { getUnarmedSaveDc } from '../../domain/combat/attack-rules.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { computeUpcastFormula, getSpellcastingMod, getSpellSlotEntries } from '../../domain/combat/spell-rules.js';
import { evaluateSpellTactics } from '../../domain/map/distance-tactics.js';
import { notify, postVttMessage } from '../../application/store/encounter-store.js';
import { resolveSpellAction, resolveUnarmedAction } from '../../application/use-cases/action-resolver.js';
import { useCounter } from '../../application/use-cases/class-actions.js';
import { requestSavingThrow } from '../../application/use-cases/save-prompt-actions.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { clearMapTargeting } from './dm-map-combat-bar.js';

export function renderSpellAndUnarmedDock({ dock, badges, addBadge, actor, target, state, mc, spellMeta }) {
  if (mc.spellName && spellMeta) {
    const tac = evaluateSpellTactics({ caster: actor, spellName: mc.spellName, target, state });
    if (tac.distanceM != null) {
      addBadge(tac.inRange ? `📏 ${formatMeters(tac.distanceM)} m (En alcance)` : `⛔ ${formatMeters(tac.distanceM)} m > ${tac.spec.range} m`, tac.inRange ? 'adv' : 'disadv');
    }
    if (tac.lineBlocked) addBadge('🧱 Pared bloquea línea de visión', 'disadv');
    if (spellMeta.concentration) addBadge(`◎ Concentración${actor.concentration ? ` (reemplaza ${actor.concentration.spell})` : ''}`, 'warn');
    if (spellMeta.save) addBadge(`Salv. ${spellMeta.save} CD ${actor.spells?.saveDc || 13}`);
    dock.append(badges);

    const resolveRow = document.createElement('div');
    resolveRow.className = 'dock-inputs';
    const slotSel = document.createElement('select');
    if (spellMeta.level === 0) {
      slotSel.innerHTML = '<option value="cantrip">Truco (gratis)</option>';
    } else {
      const slug = mc.spellName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const freeInnate = useCounter(`free-innate-${slug}`, actor);
      if (freeInnate && freeInnate.remaining > 0) {
        slotSel.innerHTML += `<option value="free-innate-${slug}">Uso innato gratis (${freeInnate.remaining}/${freeInnate.max})</option>`;
      }
      getSpellSlotEntries(actor).filter(s => s.level >= spellMeta.level).forEach(s => {
        const cnt = useCounter(s.key, actor);
        slotSel.innerHTML += `<option value="${s.key}">Espacio Nv.${s.level} (${cnt?.remaining ?? 0}/${s.max})</option>`;
      });
      slotSel.innerHTML += '<option value="none">Sin gastar espacio</option>';
    }
    const formulaEl = document.createElement('code');
    const refreshSpellFormula = () => {
      const lv = Number(slotSel.value.match(/spell-slot-(\d+)/)?.[1]) || spellMeta.level;
      const f = computeUpcastFormula(spellMeta, lv);
      formulaEl.textContent = f ? `Dados: ${f}${spellMeta.heal ? ' + mod' : ''}` : spellMeta.area || 'Efecto';
    };
    refreshSpellFormula();
    slotSel.addEventListener('change', refreshSpellFormula);

    const d20Inp = document.createElement('input');
    d20Inp.type = 'number'; d20Inp.placeholder = 'd20'; d20Inp.hidden = !spellMeta.attack;
    const valInp = document.createElement('input');
    valInp.type = 'number'; valInp.placeholder = spellMeta.heal ? 'Curación' : 'Daño';
    const roll3dBtn = document.createElement('button');
    roll3dBtn.type = 'button'; roll3dBtn.className = 'outline-btn'; roll3dBtn.textContent = '🎲 3D';
    roll3dBtn.title = 'Lanzar los dados del conjuro en 3D sobre el tablero';
    roll3dBtn.addEventListener('click', async () => {
      const lv = Number(slotSel.value.match(/spell-slot-(\d+)/)?.[1]) || spellMeta.level;
      const f = computeUpcastFormula(spellMeta, lv);
      const terms = spellMeta.heal ? [f, String(getSpellcastingMod(actor))] : [f];
      const info = f ? analyzeDiceExpressions(terms) : null;
      if (spellMeta.attack && !d20Inp.value) {
        const atkRes = await rollDice3D({
          dice: [{ sides: 20, count: 1 }], modifier: Number(actor.spells?.attack) || 0,
          label: `${actor.name} · ${mc.spellName}`, theme: 'arcane',
          targetAc: target ? getEffectiveAc(target) : null, targetName: target?.name || '', revealAc: true,
          onBroadcast: s => postVttMessage({ type: 'DICE_3D_ROLL', spec: s })
        });
        if (atkRes.chosenD20 != null) d20Inp.value = String(atkRes.chosenD20);
      } else if (info?.diceList?.length) {
        const res = await rollDice3D({
          dice: info.diceList.map(d => ({ sides: d.sides, count: d.count })), modifier: info.flatBonus || 0,
          label: `${mc.spellName}${target ? ` → ${target.name}` : ''}`, theme: spellMeta.heal ? 'emerald' : 'arcane',
          onBroadcast: s => postVttMessage({ type: 'DICE_3D_ROLL', spec: s })
        });
        valInp.value = String(Math.max(0, res.total));
        const ok = resolveSpellAction({ c: actor, name: mc.spellName, target, slotKey: slotSel.value, d20Raw: d20Inp.value.trim(), valRaw: valInp.value.trim() });
        if (ok) { state.livePreview = null; clearMapTargeting(); notify('all'); }
      }
    });
    const castBtn = document.createElement('button');
    castBtn.type = 'button'; castBtn.className = 'primary-btn'; castBtn.textContent = 'Lanzar conjuro ✧';
    castBtn.addEventListener('click', () => {
      const ok = resolveSpellAction({ c: actor, name: mc.spellName, target, slotKey: slotSel.value, d20Raw: d20Inp.value.trim(), valRaw: valInp.value.trim() });
      if (ok) { clearMapTargeting(); notify('all'); }
    });
    resolveRow.append(slotSel, formulaEl, d20Inp, valInp, roll3dBtn);
    if (spellMeta.save && target) {
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'outline-btn';
      saveBtn.textContent = `🛡 Pedir salv. ${spellMeta.save}`;
      saveBtn.addEventListener('click', () => {
        requestSavingThrow({ target, ability: spellMeta.save, dc: actor.spells?.saveDc || 13, sourceName: `${mc.spellName} (${actor.name})` });
      });
      resolveRow.append(saveBtn);
    }
    resolveRow.append(castBtn);
    dock.append(resolveRow);
    return;
  }

  if (mc.unarmedMode) {
    addBadge(`Alcance 1,5 m · CD Salv. FUE/DES: ${getUnarmedSaveDc(actor)}`, 'warn');
    dock.append(badges);
    const resolveRow = document.createElement('div');
    resolveRow.className = 'dock-inputs';
    let shoveSel = null;
    if (mc.unarmedMode === 'shove') {
      shoveSel = document.createElement('select');
      shoveSel.innerHTML = '<option value="push">Empujar 1,5 m</option><option value="prone">Derribar (Derribado)</option>';
      resolveRow.append(shoveSel);
    }
    const applyBtn = document.createElement('button');
    applyBtn.type = 'button'; applyBtn.className = 'primary-btn'; applyBtn.textContent = 'Aplicar sin armas ✓';
    applyBtn.addEventListener('click', () => {
      resolveUnarmedAction({ c: actor, mode: mc.unarmedMode, target, shoveChoice: shoveSel?.value || 'push' });
      clearMapTargeting();
      notify('all');
    });
    if ((mc.unarmedMode === 'grapple' || mc.unarmedMode === 'shove') && target) {
      const svBtn = document.createElement('button');
      svBtn.type = 'button'; svBtn.className = 'outline-btn'; svBtn.textContent = '🛡 Pedir salv. FUE/DES';
      svBtn.addEventListener('click', () => {
        requestSavingThrow({ target, ability: 'Des', dc: getUnarmedSaveDc(actor), sourceName: `${mc.unarmedMode === 'grapple' ? 'Agarre' : 'Empujón'} (${actor.name})` });
      });
      resolveRow.append(svBtn);
    }
    resolveRow.append(applyBtn);
    dock.append(resolveRow);
  }
}
