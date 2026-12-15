# @lavfactory/base-sdk

Typed TypeScript client for **lavBNKR**, the staking receipt for BNKR on Base. It reads a receipt and its position
straight from the chain, and it builds the transactions that stake, harvest, start an exit, cancel one and close.

Base only. Vaults and PONS adapters live in a separate package, `@lavfactory/rhc-sdk`, on Robinhood Chain, so a
Base application never pulls them into its bundle or into its autocomplete.

## Install

```
npm install @lavfactory/base-sdk viem
```

## Quick start

```ts
import { createReceiptClient, base, BASE_ADDRESSES } from '@lavfactory/base-sdk';

const client = createReceiptClient({ chain: base });
const tokenId = 4n;

const card = await client.receipt.card({ receipt: BASE_ADDRESSES.stakeReceipt, tokenId });
const position = await client.receipt.position({ receipt: BASE_ADDRESSES.stakeReceipt, tokenId });

console.log(card.statusLabel, card.boostLabel, card.stake);
console.log(position.unlockIn);
```

`createReceiptClient` also accepts `{ publicClient }`. Every method is exported as a free function too, with the
client as its first argument.

## Methods

| method | contract call | notes |
| --- | --- | --- |
| `card` | `cardOf(uint256)` | stake, points, boost, share, earned, cooling, withdrawable, plus `statusLabel` and `boostLabel` in the renderer's own words |
| `position` | `positionView(uint256)` | the same view with the unstake queue, which is where a cooldown countdown lives |
| `art` | `tokenURI(uint256)` | JSON data URI whose image is the drawn card; reverts once the receipt is burned |
| `accountFor` | `accountFor(uint256)` | the ERC-6551 account of a receipt, deployed or not |
| `renderer` | `descriptor()` | the renderer the receipt points at |
| `stake` | `approve`, then `deposit(uint256)` | one call mints, stakes from the receipt's own account, hands the receipt over |
| `stakedReceipt` | `Deposited` log | the token id and account of a deposit; a receipt has no return value |
| `harvest` | `claimFor(uint256)` | permissionless: the caller pays the gas, the stream lands in the account |
| `startExit` | `account.execute(staking, requestUnstake)` | stage one, signed by the holder, starts the 48 hour cooldown |
| `withdraw` | `account.execute(staking, withdraw)` | stage two, once the cooldown released the body |
| `cancelExit` | `account.execute(staking, cancelUnstake)` | returns a queued amount to the stake with its points |
| `close` | `close(uint256)` | sweeps, harvests, sends the BNKR to the holder, burns the receipt |

### The exit is two steps

```
holder wallet --execute--> receipt account --requestUnstake--> staking pool
                                    48 hours
holder wallet --close(tokenId)--> receipt sweeps withdraw + getReward + transfer, burns itself
```

`close` refuses while anything is staked or cooling: starting the exit costs points and is the holder's decision.
`prepareClose` checks `positionView` first and throws `STILL_STAKED` with the time left, instead of letting the
transaction revert.

### Card states

`statusLabel` repeats the renderer's own slot, in its order of precedence:

| state | status label |
| --- | --- |
| body withdrawn, waiting for the close | `READY TO CLOSE` |
| an unstake is queued, cooldown running | `COOLING 48H` |
| the ramp walked to the 2.00x cap | `CAPPED AT 2.00x` |
| an open position | `RAMP n%` |

`rampPercent` computes basis points first and divides by a hundred after, exactly as the card prints it, so the SDK
and the picture cannot differ by one point.

## The renderer

`tokenURI(address,uint256)`, selector `0xe9dc6375`, one function, no storage, the collection passed as an argument.
The receipt points at `0x1Fa4f2320C463bfAFB3f698C504FA41F36BbC874`. Its traits are Staking Token, Principal, Points,
Stream Earned, Points Boost, Share of Stream, Theme, TBA and Staked, and `Theme` is always `Gold`: this renderer has
one art and asks the collection about nothing but its card record.

The card is a snapshot. The `SNAPSHOT` line inside the picture names the read time, and the ramp runs on after it.
For an exact number read `position` and pin a block.

## What this SDK does not promise

* **No autonomous yield.** The receipt branch is a staking position, not a yield product. `claimFor` is
  permissionless, so a keeper is optional and the holder never has to press it, but nobody is paid to press it.
* **No fee claim.** `LavStakeReceipt` takes no fee from a position: the yield belongs to the holder's account.
* **No PONS, no vaults.** Those are Robinhood Chain, in a different package. Mixing them here would put a second
  chain into a Base bundle.

## Numbers stay raw

Amounts are `bigint` in the units of their token. Card figures arrive as formatted strings and stay strings.

## Errors

Everything raised on purpose extends `LavSdkError` and carries a `code`: `BAD_INPUT`, `BAD_CARD_URI`, `SLIPPAGE`,
`NO_ACCOUNT`, `NO_CHAIN`, `NO_VAULT`, `STILL_STAKED`, `RPC_LAG`.

## RPC behaviour

Every read resolves one block, pins all of its calls to it, and reports the height as `blockNumber`. A public load
balancer can report a head that one of its backends has not applied yet; the SDK asks for the header before handing
the number out, steps back a block while the answer lags, and raises `RPC_LAG` after three attempts. Measured on
`https://mainnet.base.org`, 19 of 20 runs of a six read smoke pass: the race is narrowed, not closed.

## Addresses

| what | where |
| --- | --- |
| lavBNKR staking receipt | `0xdf6225086120de3Ae6a690Ec6d199bD22EF835A2` |
| BNKR staking pool | `0x88470240FF0663Faefa68B1D7621b472DdD9584A` |
| BNKR token | `0x22af33fe49fd1fa80c7149773dde5890d3c76f3b` |
| renderer | `0x1Fa4f2320C463bfAFB3f698C504FA41F36BbC874` |
| ERC-6551 registry | `0x000000006551c19487814612e58FE06813775758` |
| account logic | `0x41C8F39463A868d3A88af00cd0fe7102F30E44eC` |

All on Base, 8453.

## Scripts

```
npm run typecheck
npm test                 # data URI parser and the block resolver, offline
LAV_SMOKE=1 npm test      # plus the live reads on Base
npm run smoke             # the live reads as a script
```

## Licensing

The SDK is MIT. The contracts it reads are not: `LavStakeReceipt` is UNLICENSED in its own repository, and the
renderer is UNLICENSED with all rights reserved. Binding to them from an MIT client claims nothing about their
licence.

## Status

Version 0.9.0. Author: lavFACTORY.
