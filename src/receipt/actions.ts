import { encodeFunctionData, parseEventLogs, type Address, type PublicClient, type TransactionReceipt } from 'viem';
import { bnkrStakingAbi } from '../abis/bnkrStaking.js';
import { erc20Abi } from '../abis/erc20.js';
import { stakeReceiptAbi } from '../abis/stakeReceipt.js';
import { requireChainId } from '../internal/client.js';
import { LavSdkError } from '../internal/errors.js';
import { buildExecute } from '../internal/execute.js';
import { getStakePosition } from './position.js';
import type { PreparedTx, ReadOptions } from '../types.js';

export type StakeInput = ReadOptions & {
  receipt: Address;
  /// Wallet that pays and receives the receipt.
  account: Address;
  /// Raw BNKR units. Approve the receipt for this amount first, or let the SDK build the approve.
  amount: bigint;
  approveAmount?: bigint;
};

/**
 * Builds a stake: approve BNKR to the receipt, then deposit.
 *
 * deposit mints the receipt to itself, creates the ERC-6551 account, stakes from that account and only then hands
 * the token to the depositor, in one transaction. The staking pool therefore sees the account throughout, and the
 * account address never changes, which is what keeps the points ramp alive across a sale of the receipt.
 */
export async function prepareStake(client: PublicClient, input: StakeInput): Promise<PreparedTx[]> {
  if (input.amount <= 0n) throw new LavSdkError('BAD_INPUT', 'Stake amount must be greater than zero');

  const chainId = requireChainId(client);
  const blockNumber = await client.getBlockNumber();

  const bnkr = await client.readContract({
    address: input.receipt,
    abi: stakeReceiptAbi,
    functionName: 'bnkr',
    blockNumber,
  });
  const [allowance, balance] = await Promise.all([
    client.readContract({
      address: bnkr,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [input.account, input.receipt],
      blockNumber,
    }),
    client.readContract({
      address: bnkr,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [input.account],
      blockNumber,
    }),
  ]);

  if (balance < input.amount) {
    throw new LavSdkError(
      'BAD_INPUT',
      'BNKR balance ' + balance.toString() + ' is below the stake ' + input.amount.toString(),
    );
  }

  const transactions: PreparedTx[] = [];

  if (allowance < input.amount) {
    transactions.push({
      kind: 'approve',
      chainId,
      to: bnkr,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [input.receipt, input.approveAmount ?? input.amount],
      }),
      value: 0n,
      description: 'Approve the receipt to pull BNKR',
    });
  }

  transactions.push({
    kind: 'deposit',
    chainId,
    to: input.receipt,
    data: encodeFunctionData({
      abi: stakeReceiptAbi,
      functionName: 'deposit',
      args: [input.amount],
    }),
    value: 0n,
    description: 'Stake BNKR and mint a receipt to the depositor',
    expected: { amount: input.amount },
  });

  return transactions;
}

/// The token id the deposit minted, read from the Deposited event. A call has no return value in a receipt, and the
/// id is what every later call needs, so it comes from the log.
export async function getStakedReceipt(
  client: PublicClient,
  input: { receipt: Address; transaction: TransactionReceipt },
): Promise<{ tokenId: bigint; account: Address }> {
  const [deposited] = parseEventLogs({
    abi: stakeReceiptAbi,
    logs: input.transaction.logs,
    eventName: 'Deposited',
  });
  if (deposited === undefined) {
    throw new LavSdkError('NO_VAULT', 'Receipt carries no Deposited event');
  }
  return { tokenId: deposited.args.tokenId, account: deposited.args.account };
}

export type HarvestInput = ReadOptions & { receipt: Address; tokenId: bigint; account: Address };

/**
 * Builds a harvest. claimFor is permissionless on purpose: the caller pays the gas and the tokens land in the
 * account, so the holder never has to press it and a keeper can.
 */
export async function prepareHarvest(client: PublicClient, input: HarvestInput): Promise<PreparedTx> {
  return {
    kind: 'claim',
    chainId: requireChainId(client),
    to: input.receipt,
    data: encodeFunctionData({
      abi: stakeReceiptAbi,
      functionName: 'claimFor',
      args: [input.tokenId],
    }),
    value: 0n,
    description: 'Harvest the stream into the receipt account',
  };
}

export type StartExitInput = ReadOptions & {
  receipt: Address;
  tokenId: bigint;
  /// Raw BNKR units to unstake. Partial exits are allowed and burn points proportionally.
  amount: bigint;
};

/**
 * Stage one of the exit, sent from the holder's wallet to the receipt's account.
 *
 * The staking pool counts a position by msg.sender, so the unstake has to be called by the account, and the account
 * obeys only the current receipt holder. That is why this is an execute call and not a plain call to the pool.
 */
export async function prepareStartExit(client: PublicClient, input: StartExitInput): Promise<PreparedTx> {
  if (input.amount <= 0n) throw new LavSdkError('BAD_INPUT', 'Unstake amount must be greater than zero');

  const chainId = requireChainId(client);
  const position = await getStakePosition(client, {
    receipt: input.receipt,
    tokenId: input.tokenId,
    blockNumber: input.blockNumber,
  });
  if (input.amount > position.stake) {
    throw new LavSdkError(
      'BAD_INPUT',
      'Unstake amount ' + input.amount.toString() + ' is above the staked ' + position.stake.toString(),
    );
  }

  const account = await client.readContract({
    address: input.receipt,
    abi: stakeReceiptAbi,
    functionName: 'accountFor',
    args: [input.tokenId],
  });
  const staking = await client.readContract({
    address: input.receipt,
    abi: stakeReceiptAbi,
    functionName: 'staking',
  });

  return {
    kind: 'tba-execute',
    chainId,
    to: account,
    data: buildExecute({
      to: staking,
      value: 0n,
      data: encodeFunctionData({
        abi: bnkrStakingAbi,
        functionName: 'requestUnstake',
        args: [input.amount],
      }),
    }),
    value: 0n,
    description: 'Start the unstake from the receipt account, which begins the 48 hour cooldown',
    expected: { amount: input.amount },
  };
}

/// Stage two: withdraw the body the cooldown has released into the account.
export async function prepareWithdraw(client: PublicClient, input: HarvestInput): Promise<PreparedTx> {
  const chainId = requireChainId(client);
  const [account, staking] = await Promise.all([
    client.readContract({
      address: input.receipt,
      abi: stakeReceiptAbi,
      functionName: 'accountFor',
      args: [input.tokenId],
    }),
    client.readContract({ address: input.receipt, abi: stakeReceiptAbi, functionName: 'staking' }),
  ]);

  return {
    kind: 'tba-execute',
    chainId,
    to: account,
    data: buildExecute({
      to: staking,
      value: 0n,
      data: encodeFunctionData({ abi: bnkrStakingAbi, functionName: 'withdraw' }),
    }),
    value: 0n,
    description: 'Withdraw the released body into the receipt account',
  };
}

/// Cancels one queued unstake before it unlocks and returns the amount to the stake with its points.
export async function prepareCancelExit(
  client: PublicClient,
  input: HarvestInput & { requestId: bigint },
): Promise<PreparedTx> {
  const chainId = requireChainId(client);
  const [account, staking] = await Promise.all([
    client.readContract({
      address: input.receipt,
      abi: stakeReceiptAbi,
      functionName: 'accountFor',
      args: [input.tokenId],
    }),
    client.readContract({ address: input.receipt, abi: stakeReceiptAbi, functionName: 'staking' }),
  ]);

  return {
    kind: 'tba-execute',
    chainId,
    to: account,
    data: buildExecute({
      to: staking,
      value: 0n,
      data: encodeFunctionData({
        abi: bnkrStakingAbi,
        functionName: 'cancelUnstake',
        args: [input.requestId],
      }),
    }),
    value: 0n,
    description: 'Cancel unstake request ' + input.requestId.toString(),
    expected: { requestId: input.requestId },
  };
}

/**
 * Builds the close.
 *
 * close refuses to run while anything is staked or cooling: starting the exit costs points and is the holder's
 * decision, so the SDK refuses earlier and says what is left to do. Once the body is withdrawable, close sweeps the
 * released body, harvests the stream, sends every BNKR in the account to the holder and burns the receipt.
 */
export async function prepareClose(
  client: PublicClient,
  input: ReadOptions & { receipt: Address; tokenId: bigint },
): Promise<PreparedTx> {
  const position = await getStakePosition(client, {
    receipt: input.receipt,
    tokenId: input.tokenId,
    blockNumber: input.blockNumber,
  });

  if (position.stake > 0n) {
    throw new LavSdkError(
      'STILL_STAKED',
      'Position still has ' + position.stake.toString() + ' staked, start the exit from the holder wallet first',
    );
  }
  if (position.cooling > 0n) {
    const wait = position.unlockIn === null ? 'unknown' : position.unlockIn.toString() + ' seconds';
    throw new LavSdkError(
      'STILL_STAKED',
      'Position has ' + position.cooling.toString() + ' cooling, unlock in ' + wait,
    );
  }

  return {
    kind: 'close',
    chainId: requireChainId(client),
    to: input.receipt,
    data: encodeFunctionData({
      abi: stakeReceiptAbi,
      functionName: 'close',
      args: [input.tokenId],
    }),
    value: 0n,
    description: 'Withdraw the released body, harvest the stream, send the BNKR out and burn the receipt',
    expected: { withdrawable: position.withdrawable, earned: position.earned },
  };
}
