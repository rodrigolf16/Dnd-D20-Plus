import { signed } from '../../domain/shared/formatters.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { isWeaponMasteryActive } from '../../domain/combat/session-loadout.js';
import { getSpellMeta, spellActionType } from '../../domain/combat/spell-rules.js';
import { $ } from '../shared/dom.js';
import { createActionCard } from './action-card-factory.js';

function makeWeaponCard(c, w, canAttack, handlers) {
  const rangeTxt = formatWeaponRangeLabel(w);
  const masteryTxt = isWeaponMasteryActive(c, w) ? ` · ★ ${w.mastery}` : '';
  const dmgTxt = `${w.damage || '1d4'}${w.type ? ` ${w.type}` : ''}`;
  return createActionCard({
    icon: w.range ? '🏹' : '⚔',
    typeLabel: w.equipped === true ? 'EN MANO · ATAQUE' : 'ARMA · ATAQUE',
    title: `${w.name} (${signed(w.attack || 0)})`,
    description: `${dmgTxt} · ${rangeTxt}${masteryTxt}`,
    meta: canAttack ? 'Anotar dados físicos' : 'Acción gastada',
    featured: w.equipped === true && canAttack,
    exhausted: !canAttack,
    onClick: () => handlers.openActionModal({
      name: `Ataque · ${w.name}`,
      kind: 'attack',
      attackMode: 'normal',
      weaponName: w.name
    })
  });
}

export function renderEncounterWeapons(c, canAttack, handlers) {
  const root = $('#weaponActions');
  const stowedBox = $('#encStowedWeaponsBox');
  const stowedRoot = $('#stowedWeaponActions');
  const stowedSummary = $('#encStowedWeaponsSummary');
  if (!root) return;

  root.replaceChildren();
  if (stowedRoot) stowedRoot.replaceChildren();

  const weapons = (c.weapons || []).filter(w => w.attack != null);
  const hasExplicitEquipped = weapons.some(w => w.equipped === true);
  const inHand = hasExplicitEquipped ? weapons.filter(w => w.equipped === true) : weapons;
  const stowed = hasExplicitEquipped ? weapons.filter(w => w.equipped !== true) : [];

  inHand.forEach(w => root.append(makeWeaponCard(c, w, canAttack, handlers)));

  if (stowedBox && stowedRoot) {
    stowedBox.hidden = !stowed.length;
    if (stowedSummary) stowedSummary.textContent = `Otras armas en mochila (${stowed.length})`;
    stowed.forEach(w => stowedRoot.append(makeWeaponCard(c, w, canAttack, handlers)));
  }
}

export function renderEncounterSpells(c, handlers) {
  const root = $('#spellActions');
  const badge = $('#encSpellsTabCount');
  const spells = c.spells?.names || [];
  if (badge) badge.textContent = String(spells.length);
  if (!root) return;

  root.replaceChildren();
  if (!spells.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-targets';
    empty.textContent = `${c.name} no tiene conjuros cargados en su ficha.`;
    root.append(empty);
    return;
  }

  const groups = [
    { key: 'action', label: 'ACCIÓN', avail: !!c.turnState.action },
    { key: 'bonus', label: 'ACCIÓN ADICIONAL', avail: !!c.turnState.bonus },
    { key: 'reaction', label: 'REACCIÓN', avail: !!c.turnState.reaction },
    { key: 'other', label: 'RITUAL / LARGO', avail: true }
  ];

  groups.forEach(g => {
    const list = spells.filter(name => spellActionType(name, c) === g.key);
    if (!list.length) return;

    const head = document.createElement('div');
    head.className = 'enc-sub-kicker';
    head.textContent = `${g.label} (${list.length})`;
    root.append(head);

    const grid = document.createElement('div');
    grid.className = 'action-grid enc-compact-grid';
    list.forEach(name => {
      const meta = getSpellMeta(name);
      const lvl = meta.level === 0 ? 'Truco' : `Nv. ${meta.level}`;
      const bits = [lvl];
      if (meta.range) bits.push(`${meta.range} m`);
      if (meta.concentration) bits.push('◎ Conc.');
      if (meta.damage) bits.push(meta.damage);
      if (meta.heal) bits.push(`+${meta.heal}`);
      grid.append(createActionCard({
        icon: '✧',
        typeLabel: bits.join(' · '),
        title: name,
        description: meta.desc || 'Conjuro PHB 2024.',
        meta: g.avail ? 'Lanzar / anotar' : 'Recurso gastado',
        exhausted: !g.avail,
        onClick: () => handlers.openActionModal({
          name,
          kind: 'spell',
          isMark: /marca del cazador/i.test(name)
        })
      }));
    });
    root.append(grid);
  });
}
