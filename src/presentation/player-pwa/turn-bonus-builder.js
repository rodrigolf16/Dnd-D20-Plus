import { signed } from '../../domain/shared/formatters.js';
import {
  canAddOffhandMod,
  getRageDamageBonus,
  hasDualWielder,
  hasFeature,
  hasHealingPotion,
  hasHuntersMark,
  hasLargeForm,
  hasLightWeapons
} from '../../domain/combat/combatant-features.js';
import { stripPositiveDamageMod } from '../../domain/combat/attack-rules.js';
import { getUniversalClassActions } from '../../domain/combat/class-capabilities.js';
import { getSpellMeta, spellActionType } from '../../domain/combat/spell-rules.js';

export function buildBonusMoves(c, res, attackWeapons) {
  const bonus = [];
  if (hasHuntersMark(c)) {
    bonus.push({
      id: 'bonus-mark',
      kind: 'mark',
      resourceKind: 'bonus',
      icon: '◎',
      title: c.markedTargetName ? `Cambiar Marca (${c.markedTargetName})` : 'Marca del cazador',
      costLabel: 'Adicional',
      preview: '27 m · +1d6 fuerza',
      desc: 'Marca a un enemigo (+1d6 fuerza por golpe). Usos gratis de Enemigo predilecto no gastan tu límite de 1 espacio/turno.',
      available: res.bonus
    });
  }
  if (hasFeature(c, /^furia$/i)) {
    bonus.push({
      id: 'bonus-rage',
      kind: 'rage',
      resourceKind: 'bonus',
      icon: '🔥',
      title: c.raging ? 'Terminar Furia' : 'Entrar en Furia',
      costLabel: 'Adicional',
      preview: `+${getRageDamageBonus(c)} daño FUE`,
      desc: c.raging ? 'Desactiva tu Furia actual.' : `10 min: +${getRageDamageBonus(c)} daño CaC FUE, resistencia física y Ventaja FUE (bloquea conjuros).`,
      available: c.raging || res.bonus
    });
  }
  if (hasLargeForm(c)) {
    bonus.push({
      id: 'bonus-large-form',
      kind: 'feature',
      resourceKind: 'bonus',
      icon: '⬆',
      title: c.largeFormActive ? 'Terminar Forma grande' : 'Forma grande (2×2)',
      costLabel: 'Adicional',
      preview: '+3 m · Grande',
      desc: 'Goliat (1/DL, 10 min): talla Grande 2×2 en el mapa, +3 m velocidad y Ventaja en pruebas FUE.',
      available: c.largeFormActive || res.bonus
    });
  }
  if (hasFeature(c, /acción astuta/i)) {
    bonus.push({
      id: 'bonus-cunning',
      kind: 'cunning',
      resourceKind: 'bonus',
      icon: '◈',
      title: 'Acción astuta',
      costLabel: 'Adicional',
      preview: 'Correr / Destrabar / Esconder',
      desc: 'Usá tu acción adicional para Correr, Destrabarte o Esconderte (Sigilo CD 15 → Invisible).',
      available: res.bonus
    });
  }
  if (hasFeature(c, /punter[ií]a certera/i)) {
    bonus.push({
      id: 'bonus-steady',
      kind: 'steadyAim',
      resourceKind: 'bonus',
      icon: '🎯',
      title: 'Puntería certera',
      costLabel: 'Adicional',
      preview: 'Ventaja (Vel 0 m)',
      desc: c.turnMoved ? 'Bloqueada: ya te moviste este turno.' : 'Sin moverte este turno, ganás Ventaja en tu próximo ataque.',
      available: res.bonus && !c.turnMoved
    });
  }
  if (hasFeature(c, /^forma salvaje$/i)) {
    bonus.push({
      id: 'bonus-wildshape',
      kind: 'feature',
      resourceKind: 'bonus',
      icon: '🐺',
      title: c.wildShaped ? 'Salir de Forma salvaje' : 'Forma salvaje (Luna)',
      costLabel: 'Adicional',
      preview: '+15 PG temp · CA 17',
      desc: 'Círculo de la Luna (p. 97): +15 PG temp, CA mín. 17 y podés lanzar conjuros lunares.',
      available: c.wildShaped || res.bonus
    });
  }
  if (hasFeature(c, /inspiraci[oó]n b[aá]rdica/i)) {
    bonus.push({
      id: 'bonus-bardic',
      kind: 'feature',
      resourceKind: 'bonus',
      icon: '♪',
      title: 'Inspiración bárdica',
      costLabel: 'Adicional',
      preview: '1×d8 a un aliado (18 m)',
      desc: 'El aliado suma d8 al fallar una prueba d20, al daño o como Reacción a su CA (Colegio del Valor).',
      available: res.bonus
    });
  }
  if (hasHealingPotion(c)) {
    bonus.push({
      id: 'bonus-potion',
      kind: 'potion',
      resourceKind: 'bonus',
      icon: '✚',
      title: 'Poción de curación',
      costLabel: 'Adicional',
      preview: '2×d4 + 2 PG',
      desc: 'Tirá 2×d4 + 2 en la mesa para recuperar PG.',
      available: res.bonus
    });
  }
  if (hasLightWeapons(c)) {
    const offWeapon = attackWeapons.find(w => (w.tags || []).some(t => /ligera/i.test(t))) || attackWeapons[0];
    if (offWeapon) {
      const blockedByNick = res.nickUsed && !hasDualWielder(c);
      const keepMod = canAddOffhandMod(c, offWeapon);
      const dmg = keepMod ? offWeapon.damage : stripPositiveDamageMod(offWeapon.damage);
      const allowed = res.bonus && !res.offhandUsed && !blockedByNick && res.lightAttackMade;
      bonus.push({
        id: 'bonus-offhand',
        kind: 'attack',
        attackMode: 'offhand',
        resourceKind: 'bonus',
        icon: '⚔',
        title: `Mano secundaria · ${offWeapon.name}`,
        weaponName: offWeapon.name,
        weapon: offWeapon,
        costLabel: 'Adicional',
        preview: `d20 ${signed(offWeapon.attack)} · ${dmg}`,
        desc: blockedByNick
          ? 'Mellar ya usó tu ataque extra de arma Ligera este turno (p. 214).'
          : !res.lightAttackMade
            ? 'Primero atacá con un arma Ligera en tu Acción Atacar.'
            : keepMod ? 'Suma tu mod. al daño (por estilo/dote).' : 'Regla Ligera (p. 214): no suma mod. positivo al daño.',
        available: allowed
      });
    }
  }
  getUniversalClassActions(c)
    .filter(a => a.cost === 'bonus' || a.cost === 'free')
    .forEach(a => bonus.push({
      id: a.id, kind: 'feature', resourceKind: a.cost === 'free' ? 'other' : 'bonus',
      icon: a.icon, title: a.name, costLabel: a.cost === 'free' ? 'Sin acción' : 'Adicional',
      dice: a.dice || '',
      preview: a.dice || 'Clase 2024', desc: a.short, available: a.cost === 'free' || res.bonus
    }));
  (c.customActions || [])
    .filter(ca => ca.kind === 'bonus')
    .forEach(ca => bonus.push({
      id: ca.id || `custom-${ca.name}`, kind: 'feature', resourceKind: 'bonus',
      icon: '✦', title: ca.name, costLabel: 'Adicional',
      dice: ca.dice || '', preview: ca.dice || 'Propia',
      desc: ca.description || 'Acción personalizada.', available: res.bonus
    }));
  return bonus;
}

export function buildReactionMoves(c, res, attackWeapons) {
  const meleeWeapon = attackWeapons.find(w => !w.range) || attackWeapons[0];
  const reactions = [
    {
      id: 'react-opp',
      kind: 'attack',
      attackMode: 'opportunity',
      resourceKind: 'reaction',
      icon: '↺',
      title: 'Ataque de oportunidad',
      weaponName: meleeWeapon?.name || '',
      weapon: meleeWeapon || null,
      costLabel: 'Reacción',
      preview: meleeWeapon ? `1×d20 ${signed(meleeWeapon.attack)}` : '1 ataque',
      desc: 'Cuando un enemigo sale de tu alcance sin Destrabarse.',
      available: res.reaction && !!meleeWeapon
    }
  ];
  if (hasFeature(c, /esquiva asombrosa/i)) {
    reactions.push({ id: 'react-uncanny', kind: 'feature', resourceKind: 'reaction', icon: '🛡', title: 'Esquiva asombrosa', costLabel: 'Reacción', preview: 'Mitad de daño', desc: 'Reduce a la mitad el daño de un ataque que te impacte.', available: res.reaction });
  }
  if (hasFeature(c, /cambio cr[oó]nico/i)) {
    reactions.push({ id: 'react-chronal', kind: 'feature', resourceKind: 'reaction', icon: '⏳', title: 'Cambio crónico', costLabel: 'Reacción', preview: 'Repetir 1×d20', desc: 'Obliga a repetir una tirada a 9 m.', available: res.reaction });
  }
  (c.spells?.names || []).forEach(name => {
    if (spellActionType(name, c) !== 'reaction') return;
    const meta = getSpellMeta(name);
    reactions.push({ id: `react-spell-${name}`, kind: 'spell', spellName: name, resourceKind: 'reaction', icon: '✧', title: name, costLabel: 'Reacción', preview: meta.damage || `Nv.${meta.level}`, desc: meta.desc, available: res.reaction });
  });
  return reactions;
}
