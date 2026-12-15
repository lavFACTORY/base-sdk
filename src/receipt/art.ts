import type { Address, PublicClient } from 'viem';
import { stakeReceiptAbi } from '../abis/stakeReceipt.js';
import { isDataUri, parseDataUri } from '../internal/dataUri.js';
import { resolveBlock } from '../internal/snapshot.js';
import type { ReadOptions } from '../types.js';
import type { ReceiptArt } from './types.js';

/**
 * Reads the metadata of one receipt, which is a JSON data URI whose image is the drawn card.
 *
 * tokenURI forwards to the renderer with the collection passed explicitly, so the same renderer can serve a vault.
 * After close the receipt is burned and this call reverts, which is the difference between a closed receipt and one
 * that merely has no stake left.
 */
export async function getReceiptArt(
  client: PublicClient,
  input: ReadOptions & { receipt: Address; tokenId: bigint },
): Promise<ReceiptArt> {
  const blockNumber = await resolveBlock(client, input.blockNumber);

  const uri = await client.readContract({
    address: input.receipt,
    abi: stakeReceiptAbi,
    functionName: 'tokenURI',
    args: [input.tokenId],
    blockNumber,
  });

  if (!isDataUri(uri)) {
    return {
      receipt: input.receipt,
      tokenId: input.tokenId,
      blockNumber,
      uri,
      name: '',
      description: '',
      image: '',
      imageMime: null,
    };
  }

  const decoded = parseDataUri(uri);
  const json = JSON.parse(decoded.body) as Record<string, unknown>;
  const image = typeof json['image'] === 'string' ? json['image'] : '';

  return {
    receipt: input.receipt,
    tokenId: input.tokenId,
    blockNumber,
    uri,
    name: typeof json['name'] === 'string' ? json['name'] : '',
    description: typeof json['description'] === 'string' ? json['description'] : '',
    image,
    imageMime: imageMimeOf(image),
  };
}

function imageMimeOf(image: string): string | null {
  if (image === '') return null;
  if (!isDataUri(image)) return 'external';
  const comma = image.indexOf(',');
  if (comma < 0) return null;
  const meta = image.slice(5, comma).split(';');
  return meta[0] === undefined || meta[0] === '' ? null : meta[0];
}
