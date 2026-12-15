// lavBNKR staking receipts on Base. One chain, one product, no vaults and no adapters in the graph.

export { base, BASE_ADDRESSES, ERC6551_REGISTRY, UNSTAKE_COOLDOWN_SECONDS } from './chains.js';

export { erc20Abi, accountAbi, registryAbi, descriptorAbi, stakeReceiptAbi, bnkrStakingAbi } from './abis/index.js';
export type { Erc20Abi, AccountAbi, RegistryAbi, DescriptorAbi } from './abis/index.js';

export { createReceiptClient } from './client.js';
export type { ReceiptClient, ReceiptClientConfig } from './client.js';

// the receipt
export { createReceiptModule } from './receipt/index.js';
export type { ReceiptModule } from './receipt/index.js';
export {
  getStakeCard,
  deriveState,
  rampPercent,
  rampProgressBps,
  boostLabel,
  statusLabel,
} from './receipt/card.js';
export { getStakePosition } from './receipt/position.js';
export { getReceiptArt } from './receipt/art.js';
export {
  prepareStake,
  getStakedReceipt,
  prepareHarvest,
  prepareStartExit,
  prepareWithdraw,
  prepareCancelExit,
  prepareClose,
  type StakeInput,
  type HarvestInput,
  type StartExitInput,
} from './receipt/actions.js';
export type { StakeCard, StakePosition, StakeState, UnstakeRequest, ReceiptArt } from './receipt/types.js';

// the renderer, which takes the collection as an argument
export { createDescriptorModule } from './descriptor/index.js';
export type { DescriptorModule } from './descriptor/index.js';
export { readDescriptorCard, typedTraits, type TypedTraits } from './descriptor/card.js';

// shared
export { sendPrepared } from './internal/send.js';
export { LavSdkError, CardFormatError, SlippageError } from './internal/errors.js';
export type { LavSdkErrorCode } from './internal/errors.js';
export { parseDataUri, isDataUri } from './internal/dataUri.js';
export type { ParsedDataUri } from './internal/dataUri.js';
export type {
  CardKind,
  CardTraits,
  DescriptorCard,
  PreparedTx,
  ReadOptions,
  TokenMeta,
  TxKind,
} from './types.js';
