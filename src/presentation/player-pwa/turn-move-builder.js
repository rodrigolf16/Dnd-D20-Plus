import { STANDARD_ACTIONS, UNARMED_MODES } from '../../data/rules/actions.js';
import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { getAbilityMod, getSkillBonus } from '../../domain/combat/combatant-stats.js';
import { canAddOffhandMod, hasDualWielder, hasMellarAccess } from '../../domain/combat/combatant-features.js';
import { formatWeaponRangeLabel, getWeaponRangeSpec, stripPositiveDamageMod } from '../../domain/combat/attack-rules.js';
import { canCastInCurrentForm, getSpellMeta, spellActionType } from '../../domain/combat/spell-rules.js';
import { buildBonusMoves, buildReactionMoves } from './turn-bonus-builder.js';

function dedupeWeapons(weapons) {
  const seen = new Map();
  weapons.forEach(w => {
    const base = String(w.name || '').replace(/\s*(\(2\.ª\)|\b[12])$/i, '').trim();
    const key = `${base.toLowerCase()}|${w.attack}|${w.damage}|${w.mastery || ''}`;
    if (seen.has(key)) {
      seen.get(key).count += 1;
    } else {
      seen.set(key, { weapon: w, baseName: base, count: 1 });
    }
  });
  return [...seen.values()];
}

function weaponRangeHint(w, selectedTarget) {
  const label = formatWeaponRangeLabel(w);
  if (!selectedTarget || selectedTarget.distanceM == null) return { text: label, badge: '' };
  const s = getWeaponRangeSpec(w);
  const d = selectedTarget.distanceM;
  if (selectedTarget.lineBlocked) return { text: `${label} · 🧱 Pared`, badge: 'out' };
  if (s.isMelee && d <= s.reach) return { text: `✅ ${formatMeters(d, true)} m (CaC)`, badge: 'ok' };
  if (s.isRanged && d <= s.normalRange) return { text: `✅ ${formatMeters(d, true)} m`, badge: 'ok' };
  if (s.isRanged && d <= s.longRange) return { text: `⚠ ${formatMeters(d, true)} m (largo · Desv.)`, badge: 'warn' };
  return { text: `⛔ ${formatMeters(d, true)} m (lejos)`, badge: 'out' };
}

export function buildTurnMoveCatalog(c, res, selectedTarget = null) {
  const canAttack = res.action || (res.attackSequenceOpen && res.attacksRemaining > 0);
  const hasMellar = hasMellarAccess(c);
  const nickBlockedByOffhand = res.offhandUsed && !hasDualWielder(c);
  const canNick = hasMellar && !res.nickUsed && !nickBlockedByOffhand && (res.lightAttackMade || res.baseAttackMade);
  const attackWeapons = (c.weapons || []).filter(w => !w.consumable && w.attack != null);

  const weapons = dedupeWeapons(attackWeapons).map(({ weapon: w, baseName, count }) => {
    const rh = weaponRangeHint(w, selectedTarget);
    return {
      id: `atk-${w.name}`,
      kind: 'attack',
      attackMode: 'normal',
      resourceKind: 'action',
      icon: '⚔',
      title: count > 1 ? `${baseName} ×${count}` : w.name,
      weaponName: w.name,
      weapon: w,
      rangeBadge: rh.badge,
      costLabel: res.maxAttacks > 1 ? `Acción (${res.attacksRemaining}/${res.maxAttacks})` : '1 Acción',
      preview: `d20 ${signed(w.attack)} · ${w.damage}`,
      desc: `${rh.text}${w.mastery ? ` · ★ ${w.mastery}` : ''}`,
      available: canAttack
    };
  });

  if (hasMellar) {
    const nickWeapon = attackWeapons.find(w => /mellar/i.test(w.mastery || '')) || attackWeapons[0];
    if (nickWeapon) {
      const keepMod = canAddOffhandMod(c, nickWeapon);
      const nickDmg = keepMod ? nickWeapon.damage : stripPositiveDamageMod(nickWeapon.damage);
      weapons.push({
        id: 'atk-nick',
        kind: 'attack',
        attackMode: 'nick',
        resourceKind: 'action',
        icon: '⚡',
        title: `Mellar · ${nickWeapon.name}`,
        weaponName: nickWeapon.name,
        weapon: nickWeapon,
        costLabel: 'Gratis (Mellar)',
        preview: `d20 ${signed(nickWeapon.attack)} · ${nickDmg}`,
        desc: nickBlockedByOffhand
          ? 'Ya usaste tu ataque ligero de mano secundaria este turno (p. 214).'
          : (res.lightAttackMade || res.baseAttackMade)
            ? `Ataque extra sin gastar Adicional (${keepMod ? 'con mod.' : 'sin mod. positivo al daño'}).`
            : 'Primero atacá con un arma Ligera para habilitar Mellar.',
        available: canNick
      });
    }
  }

  const spells = (c.spells?.names || [])
    .filter(name => ['action', 'bonus'].includes(spellActionType(name, c)) && !/marca del cazador/i.test(name))
    .map(name => {
      const meta = getSpellMeta(name);
      const actType = spellActionType(name, c);
      const isCantrip = meta.level === 0;
      const formCheck = canCastInCurrentForm(c, name);
      const slotBlocked = !isCantrip && res.spellSlotSpent;
      const resOk = actType === 'bonus' ? res.bonus : res.action;
      const rangeTxt = meta.range ? `${meta.range} m` : 'Lanzador';
      return {
        id: `spell-${name}`,
        kind: 'spell',
        spellName: name,
        spendsSlot: !isCantrip,
        resourceKind: actType,
        icon: '✧',
        title: `${name}${meta.concentration ? ' ◎' : ''}`,
        costLabel: actType === 'bonus' ? 'Adicional' : '1 Acción',
        preview: meta.damage ? meta.damage : meta.heal ? `Cura ${meta.heal}` : (isCantrip ? 'Truco' : `Nv.${meta.level}`),
        desc: !formCheck.allowed ? formCheck.reason : slotBlocked ? 'Ya gastaste 1 espacio este turno (solo trucos/gratis).' : `${rangeTxt} · ${meta.desc}`,
        available: formCheck.allowed && !slotBlocked && resOk
      };
    });

  const bonus = buildBonusMoves(c, res, attackWeapons);
  const reactions = buildReactionMoves(c, res, attackWeapons);

  const stealth = getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des');
  const standard = [
    ...UNARMED_MODES.map(u => ({
      id: `unarmed-${u.id}`,
      kind: 'standard',
      standardId: `unarmed-${u.id}`,
      resourceKind: 'action',
      icon: '👊',
      title: `Sin armas: ${u.name}`,
      costLabel: '1 Acción',
      preview: '1,5 m',
      desc: u.short,
      available: canAttack
    })),
    ...STANDARD_ACTIONS.map(act => ({
      id: act.id,
      kind: 'standard',
      standardId: act.id,
      resourceKind: 'action',
      icon: act.icon,
      title: act.name,
      costLabel: '1 Acción',
      preview: act.diceKind === 'stealth' ? `1×d20 ${signed(stealth)}` : act.meta,
      desc: act.short,
      available: res.action
    }))
  ];

  return { weapons, spells, bonus, reactions, standard };
}
