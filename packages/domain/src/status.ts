/** Status rules shared by the screens and the mock world. */
import { percentOf } from './format';

/** A claim at or above this rejection risk is flagged. */
export const CLAIM_FLAG_PCT = 40;
/** A bed at or above this chance counts towards "discharges today". */
export const DISCHARGE_LIKELY_PCT = 60;
/** At or above this chance the discharge is "very likely". */
export const DISCHARGE_VERY_LIKELY_PCT = 75;
/** Share of beds a branch or the group should stay under. */
export const SAFE_OCCUPANCY_PCT = 90;
/** Below this share of rostered staff present, a group is shown in orange. */
export const LOW_ATTENDANCE_PCT = 90;

/** True when a unit is at or above the safe limit, so its numbers are shown in orange. */
export function isNearlyFull(occupied: number, capacity: number): boolean {
  return percentOf(occupied, capacity) >= SAFE_OCCUPANCY_PCT;
}

/** A claim that still needs work before it is sent, because the payer is likely to reject it. */
export function isFlaggedClaim(claim: { status: string; riskPct: number }): boolean {
  return claim.status === 'open' && claim.riskPct >= CLAIM_FLAG_PCT;
}

/** Command target for buttons that are designed but not built in Phase 0: show a toast, call nothing. */
export const COMING_SOON = 'comingSoon';

/** The claim step that sends it to the payer. It cannot be undone, so the apps ask first. */
export const SUBMIT_CLAIM = 'submit';

export type BedState = 'occupied' | 'critical' | 'dischargeDue' | 'cleaning' | 'free' | 'reserved';

/** Beds with a patient in them. Reserved and cleaning beds are neither occupied nor free. */
export function isOccupied(status: BedState): boolean {
  return status === 'occupied' || status === 'critical' || status === 'dischargeDue';
}

/** Bar colour for the share of rostered staff who are present. Pass the rounded number shown on screen. */
export function attendanceTone(pct: number): 'good' | 'warning' {
  return pct < LOW_ATTENDANCE_PCT ? 'warning' : 'good';
}

/** Bar and ring colour for a "higher is worse" percentage. */
export function riskTone(pct: number): 'good' | 'caution' | 'warning' {
  if (pct >= 70) return 'warning';
  return pct >= CLAIM_FLAG_PCT ? 'caution' : 'good';
}
