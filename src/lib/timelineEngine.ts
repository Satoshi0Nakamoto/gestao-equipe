import type { ScheduleBlock } from '../types';

export const HOURS_IN_DAY = 24;
export const SLOTS_PER_HOUR = 4;
export const TOTAL_DAY_SLOTS = HOURS_IN_DAY * SLOTS_PER_HOUR; // 96 slots of 15 min
export const MINUTES_PER_SLOT = 15;
export const SLOT_PITCH_PX = 46; // 184px per hour
export const SLOT_CAPSULE_WIDTH_PX = 38;
export const CAPSULE_INSET_PX = (SLOT_PITCH_PX - SLOT_CAPSULE_WIDTH_PX) / 2;
export const TIMELINE_TOTAL_WIDTH_PX = TOTAL_DAY_SLOTS * SLOT_PITCH_PX;
export const MEMBER_COLUMN_WIDTH_PX = 278;
export const DEFAULT_SCROLL_HOUR = 7;

export function blockGeometry(startSlot: number, slotCount: number): { left: number; width: number } {
  return {
    left: startSlot * SLOT_PITCH_PX + CAPSULE_INSET_PX,
    width: Math.max(SLOT_CAPSULE_WIDTH_PX, slotCount * SLOT_PITCH_PX - CAPSULE_INSET_PX * 2),
  };
}

export function selectionBounds(
  anchorSlot: number,
  endSlot: number,
): { startSlot: number; endSlot: number; slotCount: number } {
  const startSlot = Math.max(0, Math.min(anchorSlot, endSlot));
  const clampedEnd = Math.min(TOTAL_DAY_SLOTS - 1, Math.max(anchorSlot, endSlot));
  return {
    startSlot,
    endSlot: clampedEnd,
    slotCount: Math.max(1, clampedEnd - startSlot + 1),
  };
}

/**
 * Prevents accidental overlap on the same person's row while dragging horizontally.
 */
export function clampDragEndSlot(
  anchorSlot: number,
  desiredEndSlot: number,
  rowBlocks: readonly ScheduleBlock[],
  ignoreBlockId?: string,
): number {
  const clampedDesired = Math.max(0, Math.min(TOTAL_DAY_SLOTS - 1, desiredEndSlot));
  if (clampedDesired === anchorSlot) return anchorSlot;

  const occupied = new Set<number>();
  for (const b of rowBlocks) {
    if (b.id === ignoreBlockId) continue;
    for (let s = b.startSlot; s < b.startSlot + b.slotCount; s++) {
      occupied.add(s);
    }
  }

  if (clampedDesired > anchorSlot) {
    let cur = anchorSlot;
    while (cur < clampedDesired && !occupied.has(cur + 1)) {
      cur++;
    }
    return cur;
  } else {
    let cur = anchorSlot;
    while (cur > clampedDesired && !occupied.has(cur - 1)) {
      cur--;
    }
    return cur;
  }
}

/**
 * Clamps left-handle resize so startSlot never overlaps a preceding block nor passes blockEnd.
 */
export function clampResizeStartSlot(
  desiredStartSlot: number,
  fixedEndSlot: number,
  rowBlocks: readonly ScheduleBlock[],
  blockId: string,
): number {
  let minAllowed = 0;
  for (const b of rowBlocks) {
    if (b.id === blockId) continue;
    const bEnd = b.startSlot + b.slotCount;
    if (bEnd <= fixedEndSlot && bEnd > minAllowed) {
      // Only consider blocks strictly to the left of fixedEndSlot
      if (b.startSlot < fixedEndSlot) {
        minAllowed = Math.max(minAllowed, bEnd);
      }
    }
  }
  return Math.max(minAllowed, Math.min(fixedEndSlot, desiredStartSlot));
}

/**
 * Clamps right-handle resize so endSlot never overlaps a following block nor precedes fixedStartSlot.
 */
export function clampResizeEndSlot(
  fixedStartSlot: number,
  desiredEndSlot: number,
  rowBlocks: readonly ScheduleBlock[],
  blockId: string,
): number {
  let maxAllowed = TOTAL_DAY_SLOTS - 1;
  for (const b of rowBlocks) {
    if (b.id === blockId) continue;
    if (b.startSlot > fixedStartSlot) {
      maxAllowed = Math.min(maxAllowed, b.startSlot - 1);
    }
  }
  return Math.max(fixedStartSlot, Math.min(maxAllowed, desiredEndSlot));
}

/**
 * Computes maximum contiguous free 15-min slots starting at `startSlot` on a member's row.
 */
export function maxFreeSlotsFrom(
  startSlot: number,
  rowBlocks: readonly ScheduleBlock[],
  ignoreBlockId?: string,
): number {
  let limit = TOTAL_DAY_SLOTS;
  for (const b of rowBlocks) {
    if (b.id === ignoreBlockId) continue;
    if (b.startSlot >= startSlot && b.startSlot < limit) {
      limit = b.startSlot;
    }
  }
  return Math.max(1, limit - startSlot);
}

export function minutesToSlots(minutes: number): number {
  return Math.max(1, Math.ceil(Math.max(15, minutes) / MINUTES_PER_SLOT));
}

export function slotToTimeLabel(slot: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_DAY_SLOTS, slot));
  const totalMins = clamped * MINUTES_PER_SLOT;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatSlotDuration(slotCount: number): string {
  const totalMinutes = Math.max(1, slotCount) * MINUTES_PER_SLOT;
  if (totalMinutes < 60) return `${totalMinutes}min`;
  const h = Math.floor(totalMinutes / 60);
  const rem = totalMinutes % 60;
  return rem === 0 ? `${h}h` : `${h}h ${rem}min`;
}

export function formatSlotRange(startSlot: number, slotCount: number): string {
  return `${slotToTimeLabel(startSlot)} – ${slotToTimeLabel(startSlot + slotCount)}`;
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + deltaDays);
  return toIsoDate(d);
}

export function normalizeSearchText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Extracts preparation step timer minutes (e.g. "cozinhe por 15 minutos" -> 15),
 * mirroring App VIDA's Modo Cozinha helper.
 */
export function extractMinutesFromStep(stepText: string): number | null {
  const match = stepText.match(/(\d{1,3})\s*(?:a\s*\d{1,3}\s*)?(?:min(?:uto)?s?)\b/i);
  if (!match) return null;
  const val = Number(match[1]);
  return Number.isFinite(val) && val >= 1 && val <= 240 ? val : null;
}
