import { ITEM_BY_ID } from '../data/items';
import { SPECIES_BY_ID } from '../data/species';
import { GAME_LIMITS, GameState, InventorySlot } from '../types/core';
import { awardExperience, getEligibleEvolution, teachMoveToCreature } from './creatureFactory';

/**
 * Pure Inventory Engine enforcing classic 8-bit hardware/UI limits:
 * - Active Player Bag: hard-capped at 20 slots (stackable up to 99 per slot)
 * - PC Item Storage:   hard-capped at 50 slots (stackable up to 99 per slot)
 */
export function addItemToContainer(
  slots: InventorySlot[],
  maxSlots: number,
  itemId: string,
  quantity = 1
): { slots: InventorySlot[]; ok: boolean; reason?: string } {
  if (!ITEM_BY_ID[itemId] || quantity <= 0) {
    return { slots, ok: false, reason: 'Invalid item or quantity.' };
  }

  let remaining = quantity;
  const next = slots.map((s) => ({ ...s }));

  // Stack onto existing slot up to 99
  for (const slot of next) {
    if (slot.itemId === itemId && slot.quantity < GAME_LIMITS.MAX_ITEM_STACK) {
      const canAdd = Math.min(remaining, GAME_LIMITS.MAX_ITEM_STACK - slot.quantity);
      slot.quantity += canAdd;
      remaining -= canAdd;
      if (remaining === 0) return { slots: next, ok: true };
    }
  }

  // Allocate new slots if under maxSlots cap
  while (remaining > 0) {
    if (next.length >= maxSlots) {
      return {
        slots,
        ok: false,
        reason: `Storage full (${maxSlots}/${maxSlots} slots)! Deposit or toss an item first.`,
      };
    }
    const chunk = Math.min(remaining, GAME_LIMITS.MAX_ITEM_STACK);
    next.push({ itemId, quantity: chunk });
    remaining -= chunk;
  }

  return { slots: next, ok: true };
}

export function removeItemFromContainer(
  slots: InventorySlot[],
  itemId: string,
  quantity = 1
): { slots: InventorySlot[]; ok: boolean; reason?: string } {
  const totalOwned = slots
    .filter((s) => s.itemId === itemId)
    .reduce((sum, s) => sum + s.quantity, 0);
  if (totalOwned < quantity) {
    return { slots, ok: false, reason: 'Not enough items.' };
  }

  let toRemove = quantity;
  const next: InventorySlot[] = [];
  for (const slot of slots) {
    if (slot.itemId === itemId && toRemove > 0) {
      const take = Math.min(slot.quantity, toRemove);
      const left = slot.quantity - take;
      toRemove -= take;
      if (left > 0) next.push({ itemId: slot.itemId, quantity: left });
    } else {
      next.push({ ...slot });
    }
  }
  return { slots: next, ok: true };
}

export function addItemToBag(
  state: GameState,
  itemId: string,
  quantity = 1
): { state: GameState; ok: boolean; message: string } {
  const item = ITEM_BY_ID[itemId];
  if (!item) return { state, ok: false, message: 'Unknown item.' };
  const res = addItemToContainer(state.bag, GAME_LIMITS.MAX_BAG_SLOTS, itemId, quantity);
  if (!res.ok) {
    return { state, ok: false, message: res.reason ?? 'Bag is full (20/20 slots)!' };
  }
  return {
    state: { ...state, bag: res.slots },
    ok: true,
    message: `Obtained ${quantity}x ${item.name}!`,
  };
}

export function depositBagItemToPc(
  state: GameState,
  itemId: string,
  quantity = 1
): { state: GameState; ok: boolean; message: string } {
  const item = ITEM_BY_ID[itemId];
  if (!item) return { state, ok: false, message: 'Unknown item.' };
  const rm = removeItemFromContainer(state.bag, itemId, quantity);
  if (!rm.ok) return { state, ok: false, message: rm.reason ?? 'Item not in bag.' };
  const add = addItemToContainer(state.pcItems, GAME_LIMITS.MAX_PC_ITEM_SLOTS, itemId, quantity);
  if (!add.ok) {
    return {
      state,
      ok: false,
      message: `PC Item Vault is full (${GAME_LIMITS.MAX_PC_ITEM_SLOTS}/${GAME_LIMITS.MAX_PC_ITEM_SLOTS} slots)!`,
    };
  }
  return {
    state: { ...state, bag: rm.slots, pcItems: add.slots },
    ok: true,
    message: `Stored ${quantity}x ${item.name} in PC Vault.`,
  };
}

export function withdrawPcItemToBag(
  state: GameState,
  itemId: string,
  quantity = 1
): { state: GameState; ok: boolean; message: string } {
  const item = ITEM_BY_ID[itemId];
  if (!item) return { state, ok: false, message: 'Unknown item.' };
  const rm = removeItemFromContainer(state.pcItems, itemId, quantity);
  if (!rm.ok) return { state, ok: false, message: rm.reason ?? 'Item not in PC.' };
  const add = addItemToContainer(state.bag, GAME_LIMITS.MAX_BAG_SLOTS, itemId, quantity);
  if (!add.ok) {
    return {
      state,
      ok: false,
      message: `Active Bag is full (${GAME_LIMITS.MAX_BAG_SLOTS}/${GAME_LIMITS.MAX_BAG_SLOTS} slots)!`,
    };
  }
  return {
    state: { ...state, bag: add.slots, pcItems: rm.slots },
    ok: true,
    message: `Withdrew ${quantity}x ${item.name} into Bag.`,
  };
}

export function buyShopItem(
  state: GameState,
  itemId: string,
  quantity = 1
): { state: GameState; ok: boolean; message: string } {
  const item = ITEM_BY_ID[itemId];
  if (!item || item.price <= 0) return { state, ok: false, message: 'Item not for sale.' };
  const totalCost = item.price * quantity;
  if (state.credits < totalCost) {
    return { state, ok: false, message: `Need ${totalCost} CR (you have ${state.credits} CR).` };
  }
  const bagRes = addItemToContainer(state.bag, GAME_LIMITS.MAX_BAG_SLOTS, itemId, quantity);
  if (!bagRes.ok) {
    return { state, ok: false, message: bagRes.reason ?? 'Bag full (20/20 slots)!' };
  }
  return {
    state: { ...state, credits: state.credits - totalCost, bag: bagRes.slots },
    ok: true,
    message: `Bought ${quantity}x ${item.name} for ${totalCost} CR!`,
  };
}

export function useBagItemOnParty(
  state: GameState,
  itemId: string,
  partyIndex = 0
): { state: GameState; ok: boolean; message: string } {
  const item = ITEM_BY_ID[itemId];
  if (!item) return { state, ok: false, message: 'Unknown item.' };

  const hasItem = state.bag.some((s) => s.itemId === itemId && s.quantity > 0);
  if (!hasItem) return { state, ok: false, message: 'You do not have that item.' };

  // Overworld non-creature items
  if (item.repelSteps) {
    const rm = removeItemFromContainer(state.bag, itemId, 1);
    return {
      state: { ...state, bag: rm.slots, repelStepsRemaining: item.repelSteps },
      ok: true,
      message: `Sprayed ${item.name}! Wild Furries kept back for ${item.repelSteps} steps.`,
    };
  }

  if (item.id === 'key_hover_bike') {
    return {
      state: { ...state, usingBike: !state.usingBike },
      ok: true,
      message: !state.usingBike ? 'Mounted Clipper Hover-Bike! Speed doubled!' : 'Dismounted Clipper Bike.',
    };
  }

  const target = state.party[partyIndex];
  if (!target) return { state, ok: false, message: 'Select a party Furry first.' };
  const sp = SPECIES_BY_ID[target.speciesId];

  // TM (single-use) & HM (reusable) teaching
  if (item.teachesMoveId) {
    const taught = teachMoveToCreature(target, item.teachesMoveId);
    if (!taught.learned) return { state, ok: false, message: taught.message };
    const nextParty = state.party.map((c, i) => (i === partyIndex ? taught.creature : c));
    const nextBag = item.reusable ? state.bag : removeItemFromContainer(state.bag, itemId, 1).slots;
    const nextUnlocked =
      item.hmAbility && !state.unlockedHms.includes(item.hmAbility)
        ? [...state.unlockedHms, item.hmAbility]
        : state.unlockedHms;
    return {
      state: { ...state, party: nextParty, bag: nextBag, unlockedHms: nextUnlocked },
      ok: true,
      message: `${taught.message}${item.reusable ? ' (Reusable HM)' : ' (Single-use TM consumed)'}`,
    };
  }

  // Evolution catalysts (including Chromafox branching evolutions!) -> launches dramatic Evolution Cutscene!
  if (item.evolutionStone) {
    const elig = getEligibleEvolution(target, { catalystItemId: item.id });
    if (!elig) {
      return { state, ok: false, message: `${item.name} has no effect on ${sp.name}.` };
    }
    const rm = removeItemFromContainer(state.bag, itemId, 1);
    return {
      state: {
        ...state,
        bag: rm.slots,
        pendingEvolution: {
          partyIndex,
          creatureUid: target.uid,
          fromSpeciesId: target.speciesId,
          toSpeciesId: elig.toSpeciesId,
          trigger: 'CATALYST',
          catalystItemId: item.id,
        },
      },
      ok: true,
      message: `${item.name} is resonating with ${target.nickname || sp.name}!`,
    };
  }

  // Apex Treat level up (triggers interactive Evolution Cutscene if evolution level reached!)
  if (item.rareLevelUp) {
    const needed = Math.max(1, target.nextLevelExp - target.exp);
    const res = awardExperience(target, needed, { deferEvolution: true });
    const rm = removeItemFromContainer(state.bag, itemId, 1);
    const nextParty = state.party.map((c, i) => (i === partyIndex ? res.creature : c));
    return {
      state: {
        ...state,
        party: nextParty,
        bag: rm.slots,
        pendingEvolution: res.readyEvolution
          ? {
              partyIndex,
              creatureUid: res.creature.uid,
              fromSpeciesId: res.readyEvolution.fromSpeciesId,
              toSpeciesId: res.readyEvolution.toSpeciesId,
              trigger: 'LEVEL',
            }
          : state.pendingEvolution,
      },
      ok: true,
      message: res.messages.join(' '),
    };
  }

  // Revives
  if (item.revive) {
    if (target.currentHp > 0) return { state, ok: false, message: `${sp.name} is not fainted.` };
    const restored = item.healHp && item.healHp > 1000 ? target.maxHp : Math.max(1, Math.floor(target.maxHp / 2));
    const rm = removeItemFromContainer(state.bag, itemId, 1);
    const nextParty = state.party.map((c, i) =>
      i === partyIndex ? { ...c, currentHp: restored, status: 'NONE' as const } : c
    );
    return {
      state: { ...state, party: nextParty, bag: rm.slots },
      ok: true,
      message: `Revived ${target.nickname || sp.name} with ${restored} HP!`,
    };
  }

  // HP Healing & Status Cure
  if (item.healHp || item.curesStatus) {
    if (target.currentHp <= 0) return { state, ok: false, message: 'Use a Revive Kit on fainted Furries.' };
    const nextHp = item.healHp ? Math.min(target.maxHp, target.currentHp + item.healHp) : target.currentHp;
    const nextStatus =
      item.curesStatus === 'ALL' || item.curesStatus === target.status ? 'NONE' : target.status;
    if (nextHp === target.currentHp && nextStatus === target.status) {
      return { state, ok: false, message: 'It would have no effect right now.' };
    }
    const rm = removeItemFromContainer(state.bag, itemId, 1);
    const nextParty = state.party.map((c, i) =>
      i === partyIndex ? { ...c, currentHp: nextHp, status: nextStatus } : c
    );
    return {
      state: { ...state, party: nextParty, bag: rm.slots },
      ok: true,
      message: `Used ${item.name} on ${target.nickname || sp.name}!`,
    };
  }

  return { state, ok: false, message: `Cannot use ${item.name} right here.` };
}

export function equipHeldItem(
  state: GameState,
  itemId: string,
  partyIndex = 0
): { state: GameState; ok: boolean; message: string } {
  const item = ITEM_BY_ID[itemId];
  if (!item) return { state, ok: false, message: 'Unknown relic.' };
  const target = state.party[partyIndex];
  if (!target) return { state, ok: false, message: 'Select a party Furry first.' };
  const rm = removeItemFromContainer(state.bag, itemId, 1);
  if (!rm.ok) return { state, ok: false, message: rm.reason ?? 'Item not in bag.' };

  let nextBag = rm.slots;
  const previousHeld = target.heldItemId;
  if (previousHeld) {
    const refunded = addItemToContainer(nextBag, GAME_LIMITS.MAX_BAG_SLOTS, previousHeld, 1);
    if (!refunded.ok) {
      return { state, ok: false, message: 'Bag full (20/20 slots), cannot swap held Relic!' };
    }
    nextBag = refunded.slots;
  }

  const nextParty = state.party.map((c, idx) =>
    idx === partyIndex ? { ...c, heldItemId: itemId } : c
  );
  const targetName = target.nickname || SPECIES_BY_ID[target.speciesId]?.name || 'Furry';
  return {
    state: { ...state, bag: nextBag, party: nextParty },
    ok: true,
    message: `${targetName} equipped ${item.name}${previousHeld ? ` (returned ${ITEM_BY_ID[previousHeld]?.name ?? previousHeld})` : ''}!`,
  };
}
