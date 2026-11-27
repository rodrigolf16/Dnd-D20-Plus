import { CLASSES_2024, WEAPON_DEFAULTS_2024 } from '../../data/rules/classes-2024.js';
import { getAbilityMod, getLevel } from './combatant-stats.js';
import { hasFeature } from './combatant-features.js';

export function detectCombatantClasses(c) {
  const clsText = `${c?.className || ''} ${(c?.features || []).join(' ')}`;
  return Object.values(CLASSES_2024).filter(def => def.regex.test(clsText));
}

export function getMaxAttacksForCombatant(c) {
  const lvl = getLevel(c);
  const classes = detectCombatantClasses(c);
  let maxAtks = hasFeature(c, /ataque adicional|ataque extra/i) ? 2 : 1;
  classes.forEach(def => {
    const n = def.extraAttack(lvl, c);
    if (n > maxAtks) maxAtks = n;
  });
  return maxAtks;
}

export function isWarlockPactCaster(c) {
  return detectCombatantClasses(c).some(d => d.pactMagic);
}

export function enrichWeaponWithPhb2024(weapon) {
  if (!weapon || !weapon.name) return weapon;
  const def = WEAPON_DEFAULTS_2024.find(d => d.rx.test(weapon.name));
  if (!def) return weapon;
  return {
    ...weapon,
    reach: weapon.reach ?? def.reach,
    normalRange: weapon.normalRange ?? def.normalRange,
    longRange: weapon.longRange ?? def.longRange,
    range: weapon.range ?? def.range ?? false,
    mastery: weapon.mastery || def.mastery,
    tags: Array.isArray(weapon.tags) && weapon.tags.length ? weapon.tags : [...def.tags]
  };
}

export function getAutoClassCounters(c) {
  if (!c || c.type === 'enemy') return [];
  const lvl = getLevel(c);
  const out = [];
  detectCombatantClasses(c).forEach(def => {
    out.push(...def.counters(lvl, c));
  });
  return out;
}

// Genera automáticamente los movimientos tácticos de clase (PHB 2024) para CUALQUIER PJ de las 12 clases
export function getUniversalClassActions(c) {
  if (!c || c.type === 'enemy') return [];
  const lvl = getLevel(c);
  const ids = new Set(detectCombatantClasses(c).map(d => d.id));
  const actions = [];

  if (ids.has('guerrero') || hasFeature(c, /tomar aliento|second wind/i)) {
    actions.push({
      id: 'cls-second-wind',
      icon: '💨',
      name: 'Tomar aliento',
      cost: 'bonus',
      counterKey: 'second-wind',
      dice: `1d10+${lvl}`,
      short: `Guerrero (p. 113): Adicional · recupera 1d10 + ${lvl} PG (Cambio táctico: muévete mitad vel. sin AdO).`
    });
  }
  if ((ids.has('guerrero') && lvl >= 2) || hasFeature(c, /acci[oó]n s[uú]bita|action surge/i)) {
    actions.push({
      id: 'cls-action-surge',
      icon: '⚡',
      name: 'Acción súbita',
      cost: 'free',
      counterKey: 'action-surge',
      short: 'Guerrero (p. 114): Sin acción · gana 1 Acción extra inmediata este turno (no para Magia).'
    });
  }
  if ((ids.has('guerrero') && lvl >= 9) || hasFeature(c, /indomable|indomitable/i)) {
    actions.push({
      id: 'cls-indomitable',
      icon: '🛡',
      name: 'Indomable',
      cost: 'free',
      counterKey: 'indomitable',
      short: `Guerrero (p. 114): Repite una salvación fallida sumando +${lvl}.`
    });
  }
  if (ids.has('paladin') || hasFeature(c, /imposici[oó]n de manos|lay on hands/i)) {
    actions.push({
      id: 'cls-lay-on-hands',
      icon: '✋',
      name: 'Imposición de manos',
      cost: 'bonus',
      counterKey: 'lay-on-hands',
      short: `Paladín PHB 2024 (p. 157): Acción adicional (Toque) · cura PG de tu reserva (${lvl * 5} máx.) o gasta 5 para quitar Envenenado.`
    });
  }
  if ((ids.has('paladin') && lvl >= 2) || hasFeature(c, /castigo divino|divine smite/i)) {
    actions.push({
      id: 'cls-divine-smite',
      icon: '✨',
      name: 'Castigo divino',
      cost: 'bonus',
      dice: '2d8',
      short: 'Paladín PHB 2024 (p. 158): Adicional al impactar con arma/sin armas · +2d8 radiante (+1d8/nivel espacio; +1d8 vs infernal/muerto viviente).'
    });
  }
  if (ids.has('monje') || hasFeature(c, /artes marciales|martial arts/i)) {
    const die = CLASSES_2024.monje.martialArtsDie(lvl);
    const mod = Math.max(getAbilityMod(c, 'Des'), getAbilityMod(c, 'Fue'));
    actions.push({
      id: 'cls-martial-bonus',
      icon: '🥊',
      name: 'Golpe Artes Marciales',
      cost: 'bonus',
      dice: `${die}+${mod}`,
      short: `Monje (p. 147): Acción adicional · 1 ataque sin armas gratis (${die}+${mod}).`
    });
    if (lvl >= 2) {
      actions.push({
        id: 'cls-flurry',
        icon: '🌀',
        name: 'Ráfaga de golpes',
        cost: 'bonus',
        counterKey: 'focus-points',
        dice: `2×(${die}+${mod})`,
        short: 'Monje (p. 148): 1 Punto de concentración + Adicional · 2 ataques sin armas.'
      });
      actions.push({
        id: 'cls-patient-defense',
        icon: '🛡',
        name: 'Defensa paciente',
        cost: 'bonus',
        short: 'Monje (p. 148): Adicional = Destrabarse gratis (o 1 PC = Destrabarse + Esquivar).'
      });
      actions.push({
        id: 'cls-step-wind',
        icon: '💨',
        name: 'Paso del viento',
        cost: 'bonus',
        short: 'Monje (p. 148): Adicional = Correr gratis (o 1 PC = Correr + Destrabarse + doble salto).'
      });
    }
    if (lvl >= 3) {
      actions.push({
        id: 'cls-deflect-attacks',
        icon: '✋',
        name: 'Desviar ataques',
        cost: 'reaction',
        dice: `1d10+${getAbilityMod(c, 'Des') + lvl}`,
        short: `Monje (p. 149): Reacción · reduce daño recibido en 1d10 + ${getAbilityMod(c, 'Des') + lvl}.`
      });
    }
  }
  if ((ids.has('clerigo') && lvl >= 2) || hasFeature(c, /chispa divina|canalizar divinidad/i)) {
    const dice = lvl >= 18 ? '4d8' : lvl >= 13 ? '3d8' : lvl >= 7 ? '2d8' : '1d8';
    const sab = getAbilityMod(c, 'Sab');
    actions.push({
      id: 'cls-divine-spark',
      icon: '☀',
      name: 'Chispa divina',
      cost: 'action',
      counterKey: 'channel-divinity',
      dice: `${dice}+${sab}`,
      short: `Clérigo PHB 2024 (p. 79): 9 m · cura ${dice}+${sab} PG o salv. CON para daño radiante/necrótico.`
    });
  }
  if (ids.has('hechicero') || hasFeature(c, /hechicer[ií]a innata|innate sorcery/i)) {
    actions.push({
      id: 'cls-innate-sorcery',
      icon: '🔥',
      name: 'Hechicería innata',
      cost: 'bonus',
      counterKey: 'innate-sorcery',
      short: 'Hechicero PHB 2024 (p. 122): Adicional (1 min) · +1 a tu CD de conjuros y Ventaja en ataques de conjuro.'
    });
  }
  if ((ids.has('brujo') && lvl >= 2) || hasFeature(c, /astucia m[aá]gica|magical cunning/i)) {
    actions.push({
      id: 'cls-magical-cunning',
      icon: '🌙',
      name: 'Astucia mágica',
      cost: 'action',
      counterKey: 'magical-cunning',
      short: 'Brujo PHB 2024 (p. 70): 1 min (1/DL) · recupera la mitad de tus espacios de Magia de pacto.'
    });
  }
  return actions;
}
