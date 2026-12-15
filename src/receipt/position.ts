import type { Address, PublicClient } from 'viem';
import { stakeReceiptAbi } from '../abis/stakeReceipt.js';
import { resolveSnapshot } from '../internal/snapshot.js';
import type { ReadOptions } from '../types.js';
import { deriveState, rampPercent } from './card.js';
import type { StakePosition, UnstakeRequest } from './types.js';

/**
 * Reads the assembled position view of one receipt, queue included.
 *
 * positionView returns the staking pool's own view, which carries a dynamic queue of unstake requests. That queue
 * is the only place the unlock time of a cooldown exists, so a countdown needs this call, not cardOf.
 */
export async function getStakePosition(
  client: PublicClient,
  input: ReadOptions & { receipt: Address; tokenId: bigint },
): Promise<StakePosition> {
  const { blockNumber, block } = await resolveSnapshot<{ timestamp: bigint }>(client, input.blockNumber);

  const [view, account] = await Promise.all([
    client.readContract({
      address: input.receipt,
      abi: stakeReceiptAbi,
      functionName: 'positionView',
      args: [input.tokenId],
      blockNumber,
    }),
    client.readContract({
      address: input.receipt,
      abi: stakeReceiptAbi,
      functionName: 'accountFor',
      args: [input.tokenId],
      blockNumber,
    }),
  ]);

  const queue: UnstakeRequest[] = view.queue.map((entry) => ({
    amount: entry.amount,
    readyAt: entry.readyAt,
    id: entry.id,
  }));

  const nextUnlockAt = queue.reduce<bigint | null>((soonest, entry) => {
    if (entry.readyAt <= block.timestamp) return soonest;
    if (soonest === null || entry.readyAt < soonest) return entry.readyAt;
    return soonest;
  }, null);

  const state = deriveState({
    stake: view.stake,
    cooling: view.cooling,
    withdrawable: view.withdrawable,
    capped: view.capped,
    account,
  });

  return {
    receipt: input.receipt,
    tokenId: input.tokenId,
    blockNumber,
    blockTimestamp: block.timestamp,
    stake: view.stake,
    points: view.points,
    pointsScaled: view.pointsScaled,
    weight: view.weight,
    multiplierBps: view.multiplierBps,
    shareBps: view.shareBps,
    earned: view.earned,
    startAt: view.startAt,
    capAt: view.capAt,
    capped: view.capped,
    nextStepAt: view.nextStepAt,
    stepPoints: view.stepPoints,
    cooling: view.cooling,
    withdrawable: view.withdrawable,
    queue,
    state,
    rampPct: rampPercent(view.startAt, view.capAt, block.timestamp, view.capped),
    nextUnlockAt,
    unlockIn: nextUnlockAt === null ? null : nextUnlockAt - block.timestamp,
  };
}
