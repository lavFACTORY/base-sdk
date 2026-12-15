import type { Address, PublicClient } from 'viem';
import { stakeReceiptAbi } from '../abis/stakeReceipt.js';
import { resolveSnapshot } from '../internal/snapshot.js';
import type { ReadOptions } from '../types.js';
import type { StakeCard, StakeState } from './types.js';

/**
 * Reads one staking receipt from cardOf.
 *
 * cardOf returns a flat, fixed size record built from the staking pool's position view, so it is one static call
 * and the renderer never decodes the queue. That is the call to use for a listing, a table or a status badge.
 *
 * cardOf does not revert for a burned receipt: it answers with a zero account and zero figures. The state is
 * therefore derived, and a receipt with nothing at all reads `empty`.
 */
export async function getStakeCard(
  client: PublicClient,
  input: ReadOptions & { receipt: Address; tokenId: bigint },
): Promise<StakeCard> {
  const { blockNumber, block } = await resolveSnapshot<{ timestamp: bigint }>(client, input.blockNumber);

  const [card] = await Promise.all([
    client.readContract({
      address: input.receipt,
      abi: stakeReceiptAbi,
      functionName: 'cardOf',
      args: [input.tokenId],
      blockNumber,
    }),
  ]);

  return {
    receipt: input.receipt,
    tokenId: input.tokenId,
    blockNumber,
    blockTimestamp: block.timestamp,
    account: card.account,
    token: card.token,
    stake: card.stake,
    points: card.points,
    multiplierBps: card.multiplierBps,
    shareBps: card.shareBps,
    earned: card.earned,
    startAt: card.startAt,
    capAt: card.capAt,
    capped: card.capped,
    cooling: card.cooling,
    withdrawable: card.withdrawable,
    state: deriveState(card),
    statusLabel: statusLabel(deriveState(card), card.startAt, card.capAt, block.timestamp, card.capped),
    boostLabel: boostLabel(card.multiplierBps),
    rampPct: rampPercent(card.startAt, card.capAt, block.timestamp, card.capped),
  };
}

/// The boost written the way the renderer writes it: 10000 bps is "1.00x", 14930 is "1.49x", capped at "2.00x".
/// Reproduced here so a UI and the card never disagree to the second decimal.
export function boostLabel(multiplierBps: bigint): string {
  const whole = multiplierBps / 10_000n;
  const cents = (multiplierBps % 10_000n) / 100n;
  return whole.toString() + '.' + (cents < 10n ? '0' : '') + cents.toString() + 'x';
}

/// The status slot of the card, in the renderer's own words and its own order of precedence.
export function statusLabel(
  state: StakeState,
  startAt: bigint,
  capAt: bigint,
  now: bigint,
  capped: boolean,
): string {
  if (state === 'ready-to-close') return 'READY TO CLOSE';
  if (state === 'cooling') return 'COOLING 48H';
  if (capped || state === 'capped') return 'CAPPED AT 2.00x';
  return 'RAMP ' + rampPercent(startAt, capAt, now, capped).toString() + '%';
}

type CardFields = {
  stake: bigint;
  cooling: bigint;
  withdrawable: bigint;
  capped: boolean;
  account: Address;
};

/// The order is the renderer's own: a body waiting for a close outranks a cooldown, a cooldown outranks the cap.
export function deriveState(card: CardFields): StakeState {
  if (card.account === '0x0000000000000000000000000000000000000000') return 'empty';
  if (card.stake === 0n && card.withdrawable > 0n) return 'ready-to-close';
  if (card.cooling > 0n) return 'cooling';
  if (card.capped) return 'capped';
  if (card.stake === 0n && card.withdrawable === 0n && card.cooling === 0n) return 'empty';
  return 'ramp';
}

/// Progress of the ramp in basis points, 0 to 10000, computed the way the renderer computes it.
export function rampProgressBps(startAt: bigint, capAt: bigint, now: bigint, capped: boolean): number {
  if (capped) return 10_000;
  if (capAt <= startAt || now <= startAt) return 0;
  const bps = ((now - startAt) * 10_000n) / (capAt - startAt);
  return Number(bps > 10_000n ? 10_000n : bps);
}

/// How far the boost has walked towards its 2.00x cap, as a whole percentage. The basis points are computed first and
/// then divided, exactly as the renderer prints it, so the SDK and the card cannot differ by one point.
export function rampPercent(startAt: bigint, capAt: bigint, now: bigint, capped: boolean): number {
  return Math.floor(rampProgressBps(startAt, capAt, now, capped) / 100);
}
