import { signed } from '../../domain/shared/formatters.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { $, showToast } from '../shared/dom.js';
import { getTurnResources, isLiveConnected, pwaState } from './pwa-state.js';
import {
  addInventoryItem,
  adjustCoin,
  adjustItemQty,
  getCharacterInventory,
  isWeaponEquipped,
  removeInventoryItem,
  restoreInventoryItem,
  setCoin,
  toggleWeaponEquipped
} from './inventory-store.js';

const COIN_DEFS = [
  { key: 'gp', label: 'PO (Oro)', cls: 'gold' },
  { key: 'sp', label: 'PP (Plata)', cls: 'silver' },
  { key: 'cp', label: 'PC (Cobre)', cls: 'copper' },
  { key: 'pp', label: 'PPT (Platino)', cls: 'plat' }
];

export function renderWeaponSwapList(rootEl, c, onRerender, combatRuleSel = '#invCombatSwapToggle') {
  if (!rootEl || !c) return;
  rootEl.replaceChildren();
  const weapons = (c.weapons || []).filter(w => !w.consumable && w.attack != null);
  weapons.forEach(w => {
    const equipped = isWeaponEquipped(c, w);
    const row = document.createElement('div');
    row.className = `inv-row${equipped ? ' is-equipped' : ''}`;
    row.innerHTML = `<div class="inv-row-main"><b></b><small></small></div><button type="button" class="inv-equip-btn"></button>`;
    row.querySelector('b').textContent = `${w.range ? '🏹' : '⚔'} ${w.name} (${signed(w.attack)})`;
    row.querySelector('small').textContent = `${w.damage} · ${formatWeaponRangeLabel(w)}${w.mastery ? ` · ★ ${w.mastery}` : ''}`;
    const btn = row.querySelector('.inv-equip-btn');
    btn.textContent = equipped ? '✋ En mano' : '🎒 Equipar';
    btn.classList.toggle('active', equipped);
    btn.setAttribute('aria-pressed', equipped ? 'true' : 'false');
    btn.addEventListener('click', () => {
      const combatRule = $(combatRuleSel)?.checked !== false;
      const res = getTurnResources(c);
      if (!equipped && combatRule) {
        if (!res.bonus) {
          showToast('⚠ Ya gastaste tu Acción Adicional este turno para cambiar de arma.', '#playerToast', 2800);
          return;
        }
        toggleWeaponEquipped(c, w.name, { spendBonusAction: true });
        showToast(`✋ ${w.name} equipada en mano (Adicional usada)`, '#playerToast', 2500);
      } else {
        toggleWeaponEquipped(c, w.name, { spendBonusAction: false });
        showToast(equipped ? `${w.name} guardada en mochila` : `${w.name} equipada en mano`, '#playerToast', 2000);
      }
      onRerender();
    });
    rootEl.append(row);
  });
}

function renderItemsGroup(c, rootSel, countSel, items, isPotionGroup, onRerender) {
  const root = $(rootSel);
  if (!root) return;
  root.replaceChildren();
  $(countSel).textContent = `${items.length} ${items.length === 1 ? 'tipo' : 'tipos'}`;
  if (!items.length) {
    const em = document.createElement('div');
    em.className = 'empty-card';
    em.textContent = isPotionGroup ? 'Sin pociones ni consumibles. Podés sumar abajo.' : 'Sin objetos registrados.';
    root.append(em);
    return;
  }
  items.forEach(it => {
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML = `<div class="inv-row-main"><b></b><small></small></div><div class="use-stepper"><button type="button" class="dec" aria-label="Restar 1">−</button><b class="qty"></b><button type="button" class="inc" aria-label="Sumar 1">+</button></div>`;
    row.querySelector('.inv-row-main b').textContent = it.name;
    row.querySelector('.inv-row-main small').textContent = it.qty <= 0 ? 'Agotado' : (isPotionGroup ? 'Consumible' : 'En mochila');
    row.querySelector('.qty').textContent = String(it.qty);
    row.querySelector('.dec').addEventListener('click', () => { adjustItemQty(c, it.id, -1); onRerender(); });
    row.querySelector('.inc').addEventListener('click', () => { adjustItemQty(c, it.id, 1); onRerender(); });

    if (isPotionGroup && it.qty > 0) {
      const useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.className = 'inv-use-btn';
      useBtn.textContent = 'Usar';
      useBtn.addEventListener('click', async () => {
        adjustItemQty(c, it.id, -1);
        if (/poci[oó]n de curaci[oó]n/i.test(it.name)) {
          const d1 = 1 + Math.floor(Math.random() * 4);
          const d2 = 1 + Math.floor(Math.random() * 4);
          const spec = {
            characterId: c.id, rollKind: 'heal', label: `${c.name} · Poción de curación`,
            dice: [{ sides: 4, count: 1, value: d1 }, { sides: 4, count: 1, value: d2 }], modifier: 2, theme: 'emerald'
          };
          if (isLiveConnected()) pwaState.liveClient.sendDiceRoll(spec);
          await rollDice3D(spec);
        } else {
          showToast(`Usaste 1× ${it.name}`, '#playerToast', 2200);
        }
        onRerender();
      });
      row.querySelector('.use-stepper').prepend(useBtn);
    }

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'inv-del-btn';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', `Quitar ${it.name}`);
    delBtn.addEventListener('click', () => {
      const removed = removeInventoryItem(c, it.id);
      onRerender();
      if (removed) {
        showToast(`Quitaste «${removed.item.name}»`, '#playerToast', 6000, {
          label: 'Deshacer',
          onClick: () => {
            restoreInventoryItem(c, removed.item, removed.index);
            onRerender();
          }
        });
      }
    });
    row.querySelector('.use-stepper').append(delBtn);
    root.append(row);
  });
}

export function renderInventoryTab(c, onRerender) {
  const eqRoot = $('#invEquippedWeaponsList');
  if (!eqRoot || !c) return;
  const inv = getCharacterInventory(c);

  renderWeaponSwapList(eqRoot, c, onRerender, '#invCombatSwapToggle');

  const coinsRoot = $('#invCoinsGrid');
  coinsRoot.replaceChildren();
  COIN_DEFS.forEach(cd => {
    const box = document.createElement('div');
    box.className = `inv-coin-card ${cd.cls}`;
    box.innerHTML = `<label class="coin-lbl" for="coin_${cd.key}">${cd.label}</label><input id="coin_${cd.key}" type="number" inputmode="numeric" min="0" value="${inv.coins[cd.key] || 0}"><div class="inv-coin-btns"><button type="button" data-d="-10" aria-label="Restar 10 ${cd.label}">-10</button><button type="button" data-d="-1" aria-label="Restar 1 ${cd.label}">-1</button><button type="button" data-d="1" aria-label="Sumar 1 ${cd.label}">+1</button><button type="button" data-d="10" aria-label="Sumar 10 ${cd.label}">+10</button></div>`;
    const inp = box.querySelector('input');
    inp.addEventListener('change', () => { setCoin(c, cd.key, inp.value); onRerender(); });
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      adjustCoin(c, cd.key, Number(b.dataset.d));
      onRerender();
    }));
    coinsRoot.append(box);
  });

  renderItemsGroup(c, '#invPotionsList', '#invPotionsCount', inv.items.filter(x => x.kind === 'potion'), true, onRerender);
  renderItemsGroup(c, '#invItemsList', '#invItemsCount', inv.items.filter(x => x.kind !== 'potion'), false, onRerender);
}

export function wireInventoryFormEvents(getSelectedChar, onRerender) {
  const syncToggles = (source, target) => {
    source?.addEventListener('change', () => {
      if (target) target.checked = source.checked;
    });
  };
  syncToggles($('#quickCombatSwapToggle'), $('#invCombatSwapToggle'));
  syncToggles($('#invCombatSwapToggle'), $('#quickCombatSwapToggle'));

  $('#forceReloadPwaBtn')?.addEventListener('click', async () => {
    try {
      if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); }
      if ('serviceWorker' in navigator) { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); }
    } catch {}
    location.reload();
  });
  $('#invAddItemForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const c = getSelectedChar();
    if (!c) return;
    const nameEl = $('#invNewName');
    const qtyEl = $('#invNewQty');
    const kindEl = $('#invNewKind');
    addInventoryItem(c, { name: nameEl.value, qty: Number(qtyEl.value) || 1, kind: kindEl.value });
    nameEl.value = '';
    qtyEl.value = '1';
    showToast('Objeto guardado en tu inventario', '#playerToast', 2000);
    onRerender();
  });
}
