import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/core/rng';

describe('rng', () => {
  it('одинаковый seed даёт одинаковую последовательность', () => {
    const a = mulberry32(42), b = mulberry32(42);
    for (let i = 0; i < 5; i++) expect(a()).toBe(b());
  });
});
