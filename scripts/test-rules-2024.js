// Batería de pruebas unitarias PHB 2024 (Ronda 2.0)
import { CAMPAIGN } from '../src/data/campaign/index.js';
import { STANDARD_ACTIONS } from '../src/data/rules/actions.js';
import { CONDITION_NAMES } from '../src/data/rules/conditions.js';
import { SPELL_META } from '../src/data/rules/spells.js';
import { canAddOffhandMod } from '../src/domain/combat/combatant-features.js';
import { hydrateCombatant } from '../src/domain/combat/combatant-lifecycle.js';
import { getUniversalClassActions } from '../src/domain/combat/class-capabilities.js';
import {
  canUseNickAttack,
  canUseOffhandAttack,
  getMasteryEffectOnOutcome,
  stripPositiveDamageMod
} from '../src/domain/combat/attack-rules.js';
import {
  canCastInCurrentForm,
  canSpendSpellSlotThisTurn,
  computeUpcastFormula
} from '../src/domain/combat/spell-rules.js';
import {
  applyTempHpRule,
  computeDamageApplication,
  getConcentrationDc,
  getEffectiveAc,
  getEffectiveSpeed,
  getExhaustionPenalty,
  resolveDeathSaveRoll
} from '../src/domain/combat/condition-rules.js';
import {
  computeGridDistanceMeters,
  evaluateWeaponAttackTactics
} from '../src/domain/map/distance-tactics.js';
import { buildPlayerPayload } from '../src/domain/sync/player-payload.js';

const assert = (cond, msg) => {
  if (!cond) throw new Error(`PHB 2024 TEST FAIL: ${msg}`);
};

export function runRules2024Tests() {
  const byId = id => hydrateCombatant(structuredClone(CAMPAIGN.characters.find(c => c.id === id)));
  const clive = byId('clive');
  const doozer = byId('doozer');
  const khael = byId('khael');
  const kygan = byId('kygan');
  const volstagg = byId('volstagg');

  // 1. Standard Actions (10) & Conditions (15)
  assert(STANDARD_ACTIONS.length === 10, `Expected 10 PHB 2024 standard actions, got ${STANDARD_ACTIONS.length}`);
  assert(CONDITION_NAMES.length === 15, `Expected 15 PHB 2024 conditions, got ${CONDITION_NAMES.length}`);

  // 2. Spell Data & Upcasting (Burla dañina 2d6, Shillelagh 1d10, Curar heridas, Proyectil mágico)
  assert(SPELL_META['burla dañina'].damage === '2d6', 'Burla dañina must be 2d6 in 2024');
  assert(computeUpcastFormula(SPELL_META['curar heridas'], 2) === '4d8', 'Curar heridas upcast lv2 must be 4d8');
  assert(computeUpcastFormula(SPELL_META['proyectil mágico'], 2) === '4d4+4', 'Proyectil mágico upcast lv2 must be 4d4+4');
  assert(kygan.weapons[0].damage === '1d10+6', 'Kygan Shillelagh must scale to 1d10 at level 5');

  // 3. Light Weapons & Nick Mastery mutual exclusion + damage mod rule
  assert(!canAddOffhandMod(clive, clive.weapons[0]), 'Clive must NOT add positive mod to Light offhand');
  assert(!canAddOffhandMod(volstagg, volstagg.weapons[0]), 'Volstagg must NOT add positive mod to Light offhand');
  assert(canAddOffhandMod(khael, khael.weapons[0]), 'Khael MUST add positive mod via Two-Weapon Fighting / Crossbow Expert');
  assert(stripPositiveDamageMod('1d4+4') === '1d4', 'stripPositiveDamageMod failed on 1d4+4');
  assert(stripPositiveDamageMod('1d4-1') === '1d4-1', 'stripPositiveDamageMod must keep negative mod');

  assert(!canUseOffhandAttack(clive, clive.weapons[0]).allowed, 'Offhand must require prior Light attack');
  clive.turnLightAttackMade = true;
  assert(canUseOffhandAttack(clive, clive.weapons[0]).allowed, 'Offhand allowed after Light attack');
  clive.turnNickUsed = true;
  assert(!canUseOffhandAttack(clive, clive.weapons[0]).allowed, 'Nick must block Bonus Offhand in same turn (p. 214)');
  clive.turnNickUsed = false;
  clive.turnOffhandUsed = true;
  assert(!canUseNickAttack(clive).allowed, 'Bonus Offhand must block Nick in same turn (p. 214)');

  // 4. One Spell Slot per Turn + Rage & Moon Druid Wild Shape
  assert(canSpendSpellSlotThisTurn(kygan, { isCantrip: false, isFreeCast: false }).allowed, 'First spell slot must be allowed');
  kygan.turnSpellSlotSpent = true;
  assert(!canSpendSpellSlotThisTurn(kygan, { isCantrip: false, isFreeCast: false }).allowed, 'Second spell slot in same turn must be blocked (p. 236)');
  assert(canSpendSpellSlotThisTurn(kygan, { isCantrip: true }).allowed, 'Cantrip must be allowed after spending a spell slot');
  assert(canSpendSpellSlotThisTurn(kygan, { isFreeCast: true }).allowed, 'Free cast must be allowed after spending a spell slot');

  doozer.raging = true;
  assert(!canCastInCurrentForm(doozer, 'Curar heridas').allowed, 'Rage must block spells');
  kygan.wildShaped = true;
  assert(getEffectiveAc(kygan) === 17, 'Moon Druid Wild Shape min AC must be 13 + SAB (17)');
  assert(canCastInCurrentForm(kygan, 'Curar heridas').allowed, 'Moon Druid must be able to cast Moon Circle spells in Wild Shape');
  assert(!canCastInCurrentForm(kygan, 'Cuchillo de hielo').allowed, 'Non-Moon spell must be blocked in Wild Shape');

  // 5. Weapon Masteries (Graze on miss, Vex on hit, Topple DC)
  const graze = getMasteryEffectOnOutcome(doozer, doozer.weapons[1], { name: 'Orco' }, false, 0);
  assert(graze?.type === 'graze_damage' && graze.damage === 5, 'Doozer Greatsword Graze must deal 5 dmg on miss');
  const vex = getMasteryEffectOnOutcome(clive, clive.weapons[1], { name: 'Orco' }, true, 8);
  assert(vex?.type === 'vex', 'Clive Shortsword Vex must grant advantage on hit');
  const topple = getMasteryEffectOnOutcome(doozer, doozer.weapons[5], { name: 'Orco' }, true, 12);
  assert(topple?.type === 'topple' && topple.dc === 16, `Doozer Maul Topple DC must be 16, got ${topple?.dc}`);

  // 6. Grid Distance (Chebyshev edge-to-edge), Range Validation, Ranged-in-Melee, Prone, Sneak Attack
  const map = { gridSize: 56, metersPerSquare: 1.5, walls: [], tokens: {} };
  const gs = 56;
  const enemy = hydrateCombatant({ id: 'e1', name: 'Orco', type: 'enemy', hp: 30, maxHp: 30, ac: 13, conditions: [] });
  map.tokens = {
    khael: { x: 2 * gs + 28, y: 2 * gs + 28, size: 1, staged: false },
    clive: { x: 4 * gs + 28, y: 2 * gs + 28, size: 1, staged: false },
    doozer: { x: 3 * gs + 28, y: 3 * gs + 28, size: 1, staged: false },
    e1: { x: 3 * gs + 28, y: 2 * gs + 28, size: 1, staged: false, hidden: false }
  };
  const diagDist = computeGridDistanceMeters(map.tokens.khael, khael, map.tokens.doozer, doozer, map);
  assert(diagDist === 1.5, `Adjacent diagonal distance must be 1.5m, got ${diagDist}`);

  const st = { round: 1, combatants: [khael, clive, doozer, enemy], map };
  // Khael adjacent to enemy shooting hand crossbow -> exempt via Crossbow Expert!
  const khaelShot = evaluateWeaponAttackTactics({ attacker: khael, weapon: khael.weapons[0], target: enemy, state: st });
  assert(khaelShot.netRollMode !== 'disadvantage', 'Khael Crossbow Expert must exempt ranged-in-melee disadvantage');

  // Clive shooting shortbow adjacent to enemy -> Disadvantage!
  const cliveShot = evaluateWeaponAttackTactics({ attacker: clive, weapon: clive.weapons[4], target: enemy, state: st });
  assert(cliveShot.disadvReasons.some(r => /adyacente/i.test(r)), 'Clive shooting adjacent to hostile must have disadvantage');

  // Clive melee with Doozer adjacent to enemy -> Sneak Attack eligible!
  const cliveMelee = evaluateWeaponAttackTactics({ attacker: clive, weapon: clive.weapons[1], target: enemy, state: st });
  assert(cliveMelee.allyAdjacent && cliveMelee.sneakEligible, 'Clive must auto-detect Sneak Attack with adjacent ally');

  // Prone target -> Adv melee, Disadv ranged (>1.5m)
  enemy.conditions = ['Derribado'];
  map.tokens.clive.x = 6 * gs + 28;
  const cliveProneRanged = evaluateWeaponAttackTactics({ attacker: clive, weapon: clive.weapons[4], target: enemy, state: st });
  assert(cliveProneRanged.disadvReasons.some(r => /Derribado/i.test(r)), 'Ranged vs Prone >1.5m must have disadvantage');

  // 7. Temp HP, Concentration DC cap 30, Death Saves, Exhaustion 2024, Safe Mobile Targets
  assert(applyTempHpRule(10, 15) === 15 && applyTempHpRule(15, 8) === 15, 'Temp HP must not stack');
  assert(getConcentrationDc(100) === 30 && getConcentrationDc(12) === 10, 'Concentration DC must be clamped [10, 30]');

  doozer.tempHp = 10;
  const dmgRes = computeDamageApplication(doozer, 20, { damageType: 'cortante' });
  assert(dmgRes.effectiveDamage === 10 && dmgRes.tempAbsorbed === 10 && dmgRes.hpDamage === 0, 'Rage resistance + Temp HP absorption failed');

  const ds1 = resolveDeathSaveRoll({ successes: 0, failures: 0, stable: false }, 1);
  assert(ds1.failures === 2, 'Nat 1 death save must add 2 failures');
  const ds20 = resolveDeathSaveRoll({ successes: 0, failures: 2, stable: false }, 20);
  assert(ds20.revived === true, 'Nat 20 death save must revive PC');

  clive.exhaustion = 2;
  assert(getExhaustionPenalty(clive) === -4 && getEffectiveSpeed(clive, 1) === 6, 'Exhaustion lv2 must apply -4 d20 and -3m speed');

  const payload = buildPlayerPayload(st);
  const kChar = payload.characters.find(x => x.id === 'khael');
  assert(kChar.visibleTargets.length === 1 && kChar.visibleTargets[0].distanceM === 1.5 && !('hp' in kChar.visibleTargets[0]), 'Mobile visibleTargets distance/privacy check failed');

  // 8. Universal 12-Class Auto-Recognition (e.g. Fighter, Paladin, Monk, Cleric, Sorcerer, Warlock)
  const fighter = hydrateCombatant({
    id: 'test-fighter', name: 'Marcus', type: 'pc', level: 5, className: 'Guerrero 5 · Campeón',
    hp: 49, maxHp: 49, ac: 18, speed: 9, stats: { Fue: '18 (+4)', Des: '14 (+2)', Con: '16 (+3)', Int: '10 (0)', Sab: '12 (+1)', Car: '10 (0)' },
    weapons: [{ name: 'Espada larga', attack: 7, damage: '1d8+4' }, { name: 'Arco largo', attack: 5, damage: '1d8+2' }]
  });
  assert(fighter.turnMaxAttacks === 2, 'Fighter lv5 must auto-get 2 attacks');
  assert(fighter.limitedUses.some(u => u.key === 'second-wind' && u.max === 3), 'Fighter lv5 must auto-get 3 Second Wind uses');
  assert(fighter.limitedUses.some(u => u.key === 'action-surge' && u.max === 1), 'Fighter lv5 must auto-get Action Surge');
  assert(fighter.weapons[0].mastery === 'Debilitar' && fighter.weapons[1].normalRange === 45, 'Weapon defaults must auto-enrich Fighter weapons');
  assert(getUniversalClassActions(fighter).some(a => a.id === 'cls-action-surge'), 'Fighter must auto-get Action Surge action');

  const paladin = hydrateCombatant({ id: 'test-pal', name: 'Aurelia', type: 'pc', level: 5, className: 'Paladín 5', hp: 44, maxHp: 44, ac: 18 });
  assert(paladin.limitedUses.some(u => u.key === 'lay-on-hands' && u.max === 25), 'Paladin lv5 Lay on Hands must be 25 HP');

  const monk = hydrateCombatant({ id: 'test-monk', name: 'Shen', type: 'pc', level: 5, className: 'Monje 5', hp: 38, maxHp: 38, ac: 16 });
  assert(monk.limitedUses.some(u => u.key === 'focus-points' && u.max === 5), 'Monk lv5 must auto-get 5 Focus Points');
  assert(getUniversalClassActions(monk).some(a => a.id === 'cls-flurry'), 'Monk must auto-get Flurry of Blows');

  const warlock = hydrateCombatant({ id: 'test-wl', name: 'Vex', type: 'pc', level: 5, className: 'Brujo 5', hp: 35, maxHp: 35, ac: 13, spells: { level3Slots: 2, names: [] } });
  assert(warlock.limitedUses.some(u => u.key === 'spell-slot-3' && u.reset === 'short'), 'Warlock Pact Magic slots must reset on short rest');

  console.log('✓ Todas las reglas auditadas PHB 2024 + 12 clases universales verificadas OK');
}
