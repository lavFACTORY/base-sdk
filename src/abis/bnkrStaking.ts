import { parseAbi } from 'viem';

/**
 * The BNKR staking pool on Base, transcribed from lavFACTORY/lavBNKR src/interfaces/IBnkrStaking.sol. This file
 * binds to somebody else's contract; the signatures are theirs.
 *
 * The SDK never calls the pool directly. Every write here is encoded into an ERC-6551 account `execute`, because
 * the pool counts a position by msg.sender, and msg.sender has to be the receipt's account.
 */
export const bnkrStakingAbi = parseAbi([
  'function stake(uint256 amount)',
  'function requestUnstake(uint256 amount) returns (uint64 id)',
  'function withdraw() returns (uint256 amount)',
  'function cancelUnstake(uint64 id)',
  'function getReward() returns (uint256 paid)',
  'function getRewardFor(address account) returns (uint256 paid)',
  'function exit()',
]);
