/**
 * Live smoke read against Base. Reads only, nothing is signed.
 * Run with `npm run smoke`.
 */
import { createPublicClient, http } from 'viem';
import {
  BASE_ADDRESSES,
  base,
  getReceiptArt,
  getStakeCard,
  getStakePosition,
  readDescriptorCard,
} from '../src/index.js';

const TOKEN_ID = 4n;
const client = createPublicClient({ chain: base, transport: http() });

const card = await getStakeCard(client, { receipt: BASE_ADDRESSES.stakeReceipt, tokenId: TOKEN_ID });
console.log('card', card.tokenId.toString(), 'state', card.state, 'boost', card.boostLabel);
console.log('stake', card.stake.toString(), 'earned', card.earned.toString());

const position = await getStakePosition(client, { receipt: BASE_ADDRESSES.stakeReceipt, tokenId: TOKEN_ID });
console.log('queue', position.queue.length, 'next unlock', position.nextUnlockAt?.toString() ?? 'none');

const art = await getReceiptArt(client, { receipt: BASE_ADDRESSES.stakeReceipt, tokenId: TOKEN_ID });
console.log('art', art.name, art.imageMime, art.image.slice(0, 40));

const rendered = await readDescriptorCard(client, {
  descriptor: BASE_ADDRESSES.renderer,
  collection: BASE_ADDRESSES.stakeReceipt,
  tokenId: TOKEN_ID,
});
console.log('renderer kind', rendered.kind, 'boost', rendered.typed.pointsBoost ?? 'n/a');
