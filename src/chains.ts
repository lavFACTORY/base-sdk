import { defineChain, type Chain } from 'viem';

/// Base, where the lavBNKR staking receipt lives.
export const base: Chain = defineChain({
  id: 8453,
  name: 'Base',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://mainnet.base.org'] },
  },
  blockExplorers: {
    default: { name: 'BaseScan', url: 'https://basescan.org' },
  },
});

/// ERC-6551 registry, the canonical singleton on Base and on every other chain.
export const ERC6551_REGISTRY = '0x000000006551c19487814612e58FE06813775758' as const;

/// Deployments this package reads. The account logic is the implementation itself, never the proxy in front of
/// it: it is part of every account address, so a wrong value gives a wrong account without any error.
export const BASE_ADDRESSES = {
  stakeReceipt: '0xdf6225086120de3Ae6a690Ec6d199bD22EF835A2',
  bnkrStaking: '0x88470240FF0663Faefa68B1D7621b472DdD9584A',
  bnkrToken: '0x22af33fe49fd1fa80c7149773dde5890d3c76f3b',
  accountImplementation: '0x41C8F39463A868d3A88af00cd0fe7102F30E44eC',
  renderer: '0x1Fa4f2320C463bfAFB3f698C504FA41F36BbC874',
  registry: '0x000000006551c19487814612e58FE06813775758',
} as const;

/// A staked body leaves the receipt only after the staking contract's own cooldown, 48 hours.
export const UNSTAKE_COOLDOWN_SECONDS = 48n * 60n * 60n;
