import { createPublicClient, http, type Chain, type PublicClient, type Transport } from 'viem';
import { createDescriptorModule, type DescriptorModule } from './descriptor/index.js';
import { createReceiptModule, type ReceiptModule } from './receipt/index.js';

export type ReceiptClientConfig =
  | { publicClient: PublicClient }
  | { chain: Chain; transport?: Transport };

export type ReceiptClient = {
  publicClient: PublicClient;
  /// The staking receipt: card, position, art, stake, harvest, exit, close.
  receipt: ReceiptModule;
  /// The renderer. One function, the collection as an argument.
  descriptor: DescriptorModule;
};

/**
 * The Base client: lavBNKR staking receipts and the renderer that draws them.
 *
 * This package is Base only. Nothing from another chain is reachable from it, so a Base application cannot
 * pull anything off a second chain into its bundle by accident.
 */
export function createReceiptClient(config: ReceiptClientConfig): ReceiptClient {
  const publicClient =
    'publicClient' in config
      ? config.publicClient
      : createPublicClient({ chain: config.chain, transport: config.transport ?? http() });

  return {
    publicClient,
    receipt: createReceiptModule(publicClient),
    descriptor: createDescriptorModule(publicClient),
  };
}
