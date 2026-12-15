import { createPublicClient, http } from 'viem';
import { describe, expect, it } from 'vitest';
import { BASE_ADDRESSES, base, getStakeCard, getStakePosition, readDescriptorCard } from '../src/index.js';

const LIVE = process.env['LAV_SMOKE'] === '1';

/**
 * These read the chain, so they are off by default. They prove the method names and the decoders against a receipt
 * that is deployed, which is the whole reason the package is written against the ABI rather than against the site.
 */
const suite = LIVE ? describe : describe.skip;
suite('live staking receipt', () => {
  const client = createPublicClient({ chain: base, transport: http() });
  const receipt = BASE_ADDRESSES.stakeReceipt;
  const tokenId = 4n;

  it('reads a card and derives a state', async () => {
    const card = await getStakeCard(client, { receipt, tokenId });
    expect(card.account).not.toBe('0x0000000000000000000000000000000000000000');
    expect(['ramp', 'capped', 'cooling', 'ready-to-close', 'empty']).toContain(card.state);
    expect(card.rampPct).toBeGreaterThanOrEqual(0);
    expect(card.rampPct).toBeLessThanOrEqual(100);
  });

  it('decodes the queue inside positionView', async () => {
    const position = await getStakePosition(client, { receipt, tokenId });
    expect(position.stake).toBeGreaterThan(0n);
    expect(Array.isArray(position.queue)).toBe(true);
    for (const entry of position.queue) {
      expect(typeof entry.readyAt).toBe('bigint');
      expect(typeof entry.id).toBe('bigint');
    }
  });

  it('reads the renderer and reports the staking shape', async () => {
    const card = await readDescriptorCard(client, {
      descriptor: BASE_ADDRESSES.renderer,
      collection: receipt,
      tokenId,
    });
    expect(card.kind).toBe('stake-receipt');
    expect(card.typed.body).toBeNull();
    expect(card.typed.theme).toBe('Gold');
  });
});
