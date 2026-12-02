import { signed } from '../../domain/shared/formatters.js';
import { analyzeDiceExpressions } from '../../domain/dice/dice-analyzer.js';
import { getAbilityMod, getLevel, getProficiencyBonus, getSkillBonus } from '../../domain/combat/combatant-stats.js';
import { getUnarmedSaveDc } from '../../domain/combat/attack-rules.js';
import { renderDicePills } from './pwa-state.js';
import { buildSimple3dRollButton } from './mobile-dice-sender.js';

function makeSimpleBox(cls, lbl, big, sub) {
  const box = document.createElement('div');
  box.className = `dice-box ${cls}`;
  box.innerHTML = `<span class="dice-box-label">${lbl}</span><div class="dice-formula-big">${big}</div><span class="dice-box-sub">${sub}</span>`;
  return box;
}

function makePillsBox(cls, lbl, info, sub) {
  const box = document.createElement('div');
  box.className = `dice-box ${cls}`;
  box.innerHTML = `<span class="dice-box-label">${lbl}</span><div class="dice-formula-big">${info.formula}</div><div class="dice-pills-row"></div><span class="dice-box-sub"></span>`;
  box.querySelector('.dice-pills-row').append(renderDicePills(info.diceList, info.flatBonus));
  box.querySelector('.dice-box-sub').textContent = sub;
  return box;
}

function normalizeFeatureFormula(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return '';
  const mult = txt.match(/(\d+)\s*[×x]\s*\(\s*(\d*d\d+(?:\s*[+-]\s*\d+)?)\s*\)/i);
  if (mult) {
    const times = Math.max(1, Number(mult[1]) || 1);
    const inner = mult[2].replace(/\s+/g, '');
    return Array.from({ length: times }, () => inner).join('+');
  }
  const direct = txt.match(/\d+\s*[×x]?\s*d\d+(?:\s*[+-]\s*\d+)?/i);
  return direct ? direct[0].replace(/[×x]/gi, '').replace(/\s+/g, '') : '';
}

function getBardicDieSides(c) {
  const lvl = getLevel(c);
  if (lvl >= 15) return 12;
  if (lvl >= 10) return 10;
  if (lvl >= 5) return 8;
  return 6;
}

export function renderSpecialMoveDice({ c, move, diceRoot, dice3dSlot }) {
  if (move.kind === 'potion') {
    const info = analyzeDiceExpressions(['2d4+2']);
    diceRoot.append(makePillsBox('heal', 'DADOS DE CURACIÓN', info, 'Tirá 2×d4 + 2 y cantale el total al DM'));
    if (dice3dSlot) dice3dSlot.append(buildSimple3dRollButton({ c, label: `${c.name} · Poción de curación`, rollKind: 'heal', diceList: info.diceList, modifier: info.flatBonus, theme: 'emerald', btnText: '✚ Tirar poción en TV' }));
    return { diceSummary: '2d4+2 curación', modifiersLabel: '' };
  }

  const checkMap = {
    'std-hide': { lbl: 'PRUEBA DE SIGILO (CD 15)', name: 'Sigilo', bonus: getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des'), note: 'Superá CD 15 para quedar Invisible (oculto).' },
    'std-search': { lbl: 'BUSCAR · PERCEPCIÓN / SAB', name: 'Buscar (Percepción)', bonus: getSkillBonus(c, 'Percepción') ?? getAbilityMod(c, 'Sab'), note: 'Tirá 1×d20 + Percepción (o Perspicacia/Medicina/Supervivencia).' },
    'std-study': { lbl: 'ESTUDIAR · INVESTIGACIÓN / INT', name: 'Estudiar (Investigación)', bonus: getSkillBonus(c, 'Investigación') ?? getAbilityMod(c, 'Int'), note: 'Tirá 1×d20 + Investigación (o Arcano/Historia/Naturaleza/Religión).' },
    'std-influence': { lbl: 'INFLUIR · PERSUASIÓN / CAR', name: 'Influir (Persuasión)', bonus: getSkillBonus(c, 'Persuasión') ?? getAbilityMod(c, 'Car'), note: 'Tirá 1×d20 + Persuasión (o Engaño/Intimidación, CD 15).' }
  };
  if (checkMap[move.standardId]) {
    const ck = checkMap[move.standardId];
    diceRoot.append(makeSimpleBox('atk', ck.lbl, `1×d20 ${signed(ck.bonus)}`, ck.note));
    if (dice3dSlot) dice3dSlot.append(buildSimple3dRollButton({ c, label: `${c.name} · ${ck.name}`, rollKind: 'check', diceList: [{ sides: 20, count: 1 }], modifier: Number(ck.bonus) || 0, theme: 'arcane', btnText: `🎲 Tirar ${ck.name} en TV` }));
    return { diceSummary: `1×d20 ${signed(ck.bonus)}`, modifiersLabel: '' };
  }

  if (move.standardId === 'unarmed-damage') {
    const str = getAbilityMod(c, 'Fue');
    const atkBonus = str + getProficiencyBonus(c);
    const dmgFlat = Math.max(1, 1 + str);
    const steps = document.createElement('div');
    steps.className = 'dice-steps';
    steps.append(
      makeSimpleBox('atk', '1. IMPACTAR (SIN ARMAS)', `1×d20 ${signed(atkBonus)}`, 'Tirá 1×d20 + FUE + BC (alcance 1,5 m)'),
      makeSimpleBox('dmg', '2. DAÑO CONTUNDENTE', `${dmgFlat} daño fijo`, `1 + mod. FUE (${signed(str)}) contundente`)
    );
    diceRoot.append(steps);
    if (dice3dSlot) dice3dSlot.append(buildSimple3dRollButton({ c, label: `${c.name} · Ataque sin armas`, rollKind: 'attack', diceList: [{ sides: 20, count: 1 }], modifier: atkBonus, theme: 'gold', btnText: '🎲 Tirar ataque sin armas en TV' }));
    return { diceSummary: `1×d20 ${signed(atkBonus)} / ${dmgFlat} daño`, modifiersLabel: '' };
  }

  if (move.standardId === 'unarmed-grapple' || move.standardId === 'unarmed-shove') {
    const dc = getUnarmedSaveDc(c);
    const actionLbl = move.standardId === 'unarmed-grapple' ? 'AGARRE' : 'EMPUJÓN / DERRIBAR';
    diceRoot.append(makeSimpleBox('atk', `SALVACIÓN ENEMIGO · ${actionLbl}`, `FUE / DES · CD ${dc}`, 'El objetivo debe superar la salvación (CD 8 + FUE + BC).'));
    return { diceSummary: `Salv. FUE/DES CD ${dc}`, modifiersLabel: '' };
  }

  if (move.kind === 'cunning') {
    const stealth = getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des');
    diceRoot.append(makeSimpleBox('atk', 'ACCIÓN ASTUTA (SI ESCONDERSE: CD 15)', `1×d20 ${signed(stealth)}`, 'Correr o Destrabarse no usan dados · Si elegís Esconderse tirá Sigilo.'));
    if (dice3dSlot) dice3dSlot.append(buildSimple3dRollButton({ c, label: `${c.name} · Acción astuta (Sigilo)`, rollKind: 'check', diceList: [{ sides: 20, count: 1 }], modifier: Number(stealth) || 0, theme: 'arcane', btnText: '🎲 Tirar Sigilo en TV' }));
    return { diceSummary: `Sigilo 1×d20 ${signed(stealth)}`, modifiersLabel: '' };
  }

  if (move.id === 'bonus-bardic') {
    const sides = getBardicDieSides(c);
    const info = analyzeDiceExpressions([`1d${sides}`]);
    diceRoot.append(makePillsBox('heal', 'DADO DE INSPIRACIÓN BÁRDICA', info, `Entregás 1×d${sides} a un aliado a 18 m.`));
    if (dice3dSlot) dice3dSlot.append(buildSimple3dRollButton({ c, label: `${c.name} · Inspiración bárdica`, rollKind: 'check', diceList: [{ sides, count: 1 }], modifier: 0, theme: 'gold', btnText: `♪ Tirar 1×d${sides} en TV` }));
    return { diceSummary: `1d${sides}`, modifiersLabel: '' };
  }

  const formula = normalizeFeatureFormula(move.dice || move.preview);
  if (formula) {
    const info = analyzeDiceExpressions([formula]);
    if (info.diceList.length) {
      const isHeal = /cura|aliento|manos|recupera/i.test(`${move.title} ${move.desc}`);
      diceRoot.append(makePillsBox(isHeal ? 'heal' : 'dmg', isHeal ? 'DADOS DE CURACIÓN' : 'DADOS DE LA HABILIDAD', info, `${info.breakdown} · Tirá en la mesa o proyectalo en el TV.`));
      if (dice3dSlot) {
        dice3dSlot.append(buildSimple3dRollButton({
          c, label: `${c.name} · ${move.title}`,
          rollKind: isHeal ? 'heal' : 'damage',
          diceList: info.diceList, modifier: info.flatBonus,
          theme: isHeal ? 'emerald' : 'arcane',
          btnText: `🎲 Tirar ${info.formula} en TV`
        }));
      }
      return { diceSummary: info.formula, modifiersLabel: '' };
    }
  }

  diceRoot.append(makeSimpleBox('neutral', 'SIN TIRADA DE DADOS', move.preview || 'Efecto directo', 'Confirmá para avisar al DM y seguir tu turno.'));
  return { diceSummary: move.preview || '', modifiersLabel: '' };
}
