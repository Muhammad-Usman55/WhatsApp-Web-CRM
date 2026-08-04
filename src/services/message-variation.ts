import type { MessageVariation } from '../types/campaign';

export function pickVariation(variations: MessageVariation[]): MessageVariation {
  if (variations.length === 0) {
    throw new Error('No message variations provided');
  }
  if (variations.length === 1) return variations[0];

  const totalWeight = variations.reduce((sum, v) => sum + v.weight, 0);
  let random = Math.random() * totalWeight;

  for (const variation of variations) {
    random -= variation.weight;
    if (random <= 0) return variation;
  }

  return variations[variations.length - 1];
}
