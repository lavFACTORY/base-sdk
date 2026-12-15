/**
 * LavStakeReceipt on Base, transcribed from lavFACTORY/lavBNKR src/LavStakeReceipt.sol and its two interfaces.
 *
 * Two functions return structs, and `positionView` returns a struct with a dynamic array inside, so this ABI is
 * written as plain JSON rather than in the human readable form: a wrong component order would decode into the
 * wrong fields without any error, and the queue is the part the receipt's own comments warn about.
 */
export const stakeReceiptAbi = [
  // ------------------------------------------------------------------ writes
  {
    type: 'function',
    name: 'deposit',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'amount', type: 'uint256' }],
    outputs: [
      { name: 'tokenId', type: 'uint256' },
      { name: 'account', type: 'address' },
    ],
  },
  {
    type: 'function',
    name: 'claimFor',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: 'paid', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'close',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'setDescriptor',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'next', type: 'address' }],
    outputs: [],
  },
  { type: 'function', name: 'freezeDescriptor', stateMutability: 'nonpayable', inputs: [], outputs: [] },
  {
    type: 'function',
    name: 'approve',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'tokenId', type: 'uint256' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'setApprovalForAll',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'operator', type: 'address' },
      { name: 'approved', type: 'bool' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'transferFrom',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'from', type: 'address' },
      { name: 'to', type: 'address' },
      { name: 'tokenId', type: 'uint256' },
    ],
    outputs: [],
  },

  // ------------------------------------------------------------------ reads
  {
    type: 'function',
    name: 'cardOf',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [
      {
        name: 'c',
        type: 'tuple',
        components: [
          { name: 'tokenId', type: 'uint256' },
          { name: 'account', type: 'address' },
          { name: 'token', type: 'address' },
          { name: 'stake', type: 'uint256' },
          { name: 'points', type: 'uint256' },
          { name: 'multiplierBps', type: 'uint256' },
          { name: 'shareBps', type: 'uint256' },
          { name: 'earned', type: 'uint256' },
          { name: 'startAt', type: 'uint256' },
          { name: 'capAt', type: 'uint256' },
          { name: 'capped', type: 'bool' },
          { name: 'cooling', type: 'uint256' },
          { name: 'withdrawable', type: 'uint256' },
        ],
      },
    ],
  },
  {
    type: 'function',
    name: 'positionView',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'stake', type: 'uint256' },
          { name: 'points', type: 'uint256' },
          { name: 'pointsScaled', type: 'uint256' },
          { name: 'weight', type: 'uint256' },
          { name: 'multiplierBps', type: 'uint256' },
          { name: 'shareBps', type: 'uint256' },
          { name: 'earned', type: 'uint256' },
          { name: 'startAt', type: 'uint256' },
          { name: 'capAt', type: 'uint256' },
          { name: 'capped', type: 'bool' },
          { name: 'nextStepAt', type: 'uint256' },
          { name: 'stepPoints', type: 'uint256' },
          { name: 'cooling', type: 'uint256' },
          { name: 'withdrawable', type: 'uint256' },
          {
            name: 'queue',
            type: 'tuple[]',
            components: [
              { name: 'amount', type: 'uint128' },
              { name: 'readyAt', type: 'uint64' },
              { name: 'id', type: 'uint64' },
            ],
          },
        ],
      },
    ],
  },
  {
    type: 'function',
    name: 'accountFor',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function',
    name: 'accountOf',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function',
    name: 'tokenURI',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'string' }],
  },
  { type: 'function', name: 'contractURI', stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'string' }] },
  {
    type: 'function',
    name: 'receiptPalette',
    stateMutability: 'view',
    inputs: [{ name: '', type: 'uint256' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  { type: 'function', name: 'descriptor', stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'address' }] },
  {
    type: 'function',
    name: 'descriptorFrozen',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'bool' }],
  },
  { type: 'function', name: 'bnkr', stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'address' }] },
  { type: 'function', name: 'staking', stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'address' }] },
  {
    type: 'function',
    name: 'accountImplementation',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
  { type: 'function', name: 'owner', stateMutability: 'view', inputs: [], outputs: [{ name: '', type: 'address' }] },
  {
    type: 'function',
    name: 'lastTokenId',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'ownerOf',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }],
  },
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },

  // ------------------------------------------------------------------ events
  {
    type: 'event',
    name: 'Deposited',
    inputs: [
      { name: 'tokenId', type: 'uint256', indexed: true },
      { name: 'account', type: 'address', indexed: true },
      { name: 'depositor', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'HarvestTriggered',
    inputs: [
      { name: 'tokenId', type: 'uint256', indexed: true },
      { name: 'account', type: 'address', indexed: true },
      { name: 'caller', type: 'address', indexed: true },
      { name: 'paid', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'Closed',
    inputs: [
      { name: 'tokenId', type: 'uint256', indexed: true },
      { name: 'account', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'Transfer',
    inputs: [
      { name: 'from', type: 'address', indexed: true },
      { name: 'to', type: 'address', indexed: true },
      { name: 'tokenId', type: 'uint256', indexed: true },
    ],
  },
] as const;
