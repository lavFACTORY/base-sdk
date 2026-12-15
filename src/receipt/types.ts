import type { Address } from 'viem';

/// The four states the renderer draws in its top right slot, in its own order of precedence, plus `empty` for a
/// receipt whose position is gone.
export type StakeState = 'ready-to-close' | 'cooling' | 'capped' | 'ramp' | 'empty';

/// One entry of the staking pool's unstake queue. This array is the reason positionView is decoded with an explicit
/// component layout: a wrong order reverts or silently crosses the numbers.
export type UnstakeRequest = {
  amount: bigint;
  readyAt: bigint;
  id: bigint;
};

/// The flat record cardOf returns, plus the few values the SDK derives from it.
export type StakeCard = {
  receipt: Address;
  tokenId: bigint;
  blockNumber: bigint;
  blockTimestamp: bigint;
  account: Address;
  token: Address;
  stake: bigint;
  points: bigint;
  /// The time boost in bps. It ramps to 20000, which is the 2.00x cap.
  multiplierBps: bigint;
  shareBps: bigint;
  earned: bigint;
  startAt: bigint;
  capAt: bigint;
  capped: boolean;
  cooling: bigint;
  withdrawable: bigint;
  state: StakeState;
  /// The status slot in the renderer's own words: READY TO CLOSE, COOLING 48H, CAPPED AT 2.00x, RAMP n%.
  statusLabel: string;
  /// The boost as the renderer writes it: "1.00x" up to "2.00x".
  boostLabel: string;
  /// Share of the ramp walked, 0 to 100. 100 when the boost is capped.
  rampPct: number;
};

/// The assembled position view, queue included, plus the derived state and the soonest unlock.
export type StakePosition = {
  receipt: Address;
  tokenId: bigint;
  blockNumber: bigint;
  blockTimestamp: bigint;
  stake: bigint;
  points: bigint;
  pointsScaled: bigint;
  weight: bigint;
  multiplierBps: bigint;
  shareBps: bigint;
  earned: bigint;
  startAt: bigint;
  capAt: bigint;
  capped: boolean;
  nextStepAt: bigint;
  stepPoints: bigint;
  cooling: bigint;
  withdrawable: bigint;
  queue: UnstakeRequest[];
  state: StakeState;
  rampPct: number;
  /// The earliest readyAt in the queue, null when nothing is cooling.
  nextUnlockAt: bigint | null;
  /// Seconds until that unlock, 0 when it has passed, null when nothing is cooling.
  unlockIn: bigint | null;
};

/// The metadata the renderer answers, which is a JSON data URI holding the card as its image.
export type ReceiptArt = {
  receipt: Address;
  tokenId: bigint;
  blockNumber: bigint;
  uri: string;
  name: string;
  description: string;
  image: string;
  imageMime: string | null;
};
