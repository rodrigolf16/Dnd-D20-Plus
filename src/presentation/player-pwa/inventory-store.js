import { getLocalTracker, isLiveConnected, persistLocalTrackers, pwaState } from './pwa-state.js';

function isConsumableName(name) {
  return /poci[oó]n|antitoxina|elixir|virote|flecha|aceite|baya|pergamino|antorcha/i.test(String(name || ''));
}

function buildInitialInventory(c) {
  const atkWeapons = (c.weapons || []).filter(w => !w.consumable && w.attack != null);
  const explicitEquipped = atkWeapons.filter(w => w.equipped === true).map(w => w.name);
  const equippedWeapons = explicitEquipped.length
    ? explicitEquipped
    : atkWeapons.slice(0, Math.min(2, atkWeapons.length)).map(w => w.name);

  const items = [];
  const seen = new Set();
  const addItem = (rawName, qty = 1, kind = null) => {
    const clean = String(rawName || '').trim();
    if (!clean || /^monedas$/i.test(clean)) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const mQty = clean.match(/×\s*(\d+)/);
    const finalQty = mQty ? Number(mQty[1]) : qty;
    const label = clean.replace(/\s*×\s*\d+/, '').trim();
    const itemKind = kind || (isConsumableName(label) ? 'potion' : 'item');
    items.push({ id: `inv-${items.length + 1}-${Date.now()}`, name: label, qty: Math.max(1, finalQty), kind: itemKind });
  };

  if (Array.isArray(c.inventoryItems) && c.inventoryItems.length) {
    c.inventoryItems.forEach(it => items.push({ ...it }));
  } else {
    (c.weapons || []).filter(w => w.consumable).forEach(w => addItem(w.name, 1, 'potion'));
    (c.equipment || []).forEach(eq => addItem(eq, 1));
  }

  return {
    equippedWeapons,
    coins: c.coins ? { pp: 0, gp: 15, sp: 0, cp: 0, ...c.coins } : { pp: 0, gp: 15, sp: 0, cp: 0 },
    items
  };
}

export function getCharacterInventory(c) {
  const loc = getLocalTracker(c);
  if (!loc.inventory) {
    loc.inventory = buildInitialInventory(c);
    persistLocalTrackers();
  }
  return loc.inventory;
}

export function isWeaponEquipped(c, weapon) {
  if (!c || !weapon) return false;
  const inv = getCharacterInventory(c);
  return inv.equippedWeapons.some(n => n.toLowerCase() === String(weapon.name || '').toLowerCase());
}

function syncInventoryToDm(c, inv, extra = {}) {
  persistLocalTrackers();
  if (isLiveConnected() && pwaState.liveClient) {
    pwaState.liveClient.sendInventoryUpdate({
      characterId: c.id,
      equippedWeapons: [...inv.equippedWeapons],
      coins: { ...inv.coins },
      items: inv.items.map(x => ({ ...x })),
      ...extra
    });
  }
}

export function toggleWeaponEquipped(c, weaponName, { spendBonusAction = false } = {}) {
  const inv = getCharacterInventory(c);
  const low = String(weaponName || '').toLowerCase();
  const exists = inv.equippedWeapons.some(n => n.toLowerCase() === low);
  if (exists) {
    inv.equippedWeapons = inv.equippedWeapons.filter(n => n.toLowerCase() !== low);
  } else {
    inv.equippedWeapons.push(weaponName);
  }
  if (spendBonusAction) {
    const loc = getLocalTracker(c);
    loc.bonus = false;
  }
  syncInventoryToDm(c, inv, { spentBonusAction: spendBonusAction, swappedWeapon: weaponName });
  return !exists;
}

export function adjustCoin(c, key, delta) {
  const inv = getCharacterInventory(c);
  inv.coins[key] = Math.max(0, (Number(inv.coins[key]) || 0) + delta);
  syncInventoryToDm(c, inv);
}

export function setCoin(c, key, value) {
  const inv = getCharacterInventory(c);
  inv.coins[key] = Math.max(0, Math.floor(Number(value) || 0));
  syncInventoryToDm(c, inv);
}

export function adjustItemQty(c, itemId, delta) {
  const inv = getCharacterInventory(c);
  const it = inv.items.find(x => x.id === itemId);
  if (!it) return null;
  it.qty = Math.max(0, (Number(it.qty) || 0) + delta);
  syncInventoryToDm(c, inv);
  return it;
}

export function addInventoryItem(c, { name, qty = 1, kind = 'item' }) {
  const clean = String(name || '').trim();
  if (!clean) return;
  const inv = getCharacterInventory(c);
  inv.items.unshift({
    id: `inv-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    name: clean,
    qty: Math.max(1, Math.floor(Number(qty) || 1)),
    kind: kind === 'potion' ? 'potion' : 'item'
  });
  syncInventoryToDm(c, inv);
}

export function removeInventoryItem(c, itemId) {
  const inv = getCharacterInventory(c);
  const index = inv.items.findIndex(x => x.id === itemId);
  if (index < 0) return null;
  const [removed] = inv.items.splice(index, 1);
  syncInventoryToDm(c, inv);
  return { item: removed, index };
}

export function restoreInventoryItem(c, item, index = 0) {
  if (!item) return;
  const inv = getCharacterInventory(c);
  if (inv.items.some(x => x.id === item.id)) return;
  const safeIndex = Math.max(0, Math.min(index, inv.items.length));
  inv.items.splice(safeIndex, 0, { ...item });
  syncInventoryToDm(c, inv);
}
