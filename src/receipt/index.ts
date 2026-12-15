import type { Address, PublicClient } from 'viem';
import { stakeReceiptAbi } from '../abis/stakeReceipt.js';
import { resolveBlock } from '../internal/snapshot.js';
import {
  getStakedReceipt,
  prepareCancelExit,
  prepareClose,
  prepareHarvest,
  prepareStake,
  prepareStartExit,
  prepareWithdraw,
} from './actions.js';
import { getReceiptArt } from './art.js';
import { getStakeCard } from './card.js';
import { getStakePosition } from './position.js';

/// The BNKR staking receipt branch, bound to one client. Every method is also exported as a free function.
export function createReceiptModule(client: PublicClient) {
  return {
    abi: stakeReceiptAbi,
    card: (input: Parameters<typeof getStakeCard>[1]) => getStakeCard(client, input),
    position: (input: Parameters<typeof getStakePosition>[1]) => getStakePosition(client, input),
    art: (input: Parameters<typeof getReceiptArt>[1]) => getReceiptArt(client, input),
    stake: (input: Parameters<typeof prepareStake>[1]) => prepareStake(client, input),
    stakedReceipt: (input: Parameters<typeof getStakedReceipt>[1]) => getStakedReceipt(client, input),
    harvest: (input: Parameters<typeof prepareHarvest>[1]) => prepareHarvest(client, input),
    startExit: (input: Parameters<typeof prepareStartExit>[1]) => prepareStartExit(client, input),
    withdraw: (input: Parameters<typeof prepareWithdraw>[1]) => prepareWithdraw(client, input),
    cancelExit: (input: Parameters<typeof prepareCancelExit>[1]) => prepareCancelExit(client, input),
    close: (input: Parameters<typeof prepareClose>[1]) => prepareClose(client, input),
    /// The renderer the receipt points at. The same ABI serves a vault, so a caller can read a staking receipt
    /// card through the descriptor module too.
    renderer: async (input: { receipt: Address; blockNumber?: bigint }): Promise<Address> =>
      client.readContract({
        address: input.receipt,
        abi: stakeReceiptAbi,
        functionName: 'descriptor',
        blockNumber: await resolveBlock(client, input.blockNumber),
      }),
    /// The account of a receipt, deployed or not.
    accountFor: async (input: {
      receipt: Address;
      tokenId: bigint;
      blockNumber?: bigint;
    }): Promise<Address> =>
      client.readContract({
        address: input.receipt,
        abi: stakeReceiptAbi,
        functionName: 'accountFor',
        args: [input.tokenId],
        blockNumber: await resolveBlock(client, input.blockNumber),
      }),
  };
}

export type ReceiptModule = ReturnType<typeof createReceiptModule>;
