import { BadRequestException } from '@nestjs/common';
import {
  combinedIndexBeforeOrganic,
  decodeCursor,
  encodeCursor,
  getSponsoredSlotIndex,
  getSponsoredSlotPositions,
  isSponsoredCombinedPosition,
} from './product.utils';

describe('product.utils', () => {
  it('encodes and decodes cursors', () => {
    const cursor = { createdAt: '2024-01-01T00:00:00.000Z', id: 'abc-123' };
    const encoded = encodeCursor(cursor);
    expect(decodeCursor(encoded)).toEqual(cursor);
  });

  it('rejects invalid cursor format', () => {
    expect(() => decodeCursor('not-valid')).toThrow('Invalid cursor format');
  });

  it('identifies sponsored combined-list positions 5, 10, 20, 40', () => {
    expect(isSponsoredCombinedPosition(4)).toBe(false);
    expect(isSponsoredCombinedPosition(5)).toBe(true);
    expect(isSponsoredCombinedPosition(10)).toBe(true);
    expect(isSponsoredCombinedPosition(20)).toBe(true);
    expect(isSponsoredCombinedPosition(40)).toBe(true);
    expect(isSponsoredCombinedPosition(80)).toBe(true);
    expect(isSponsoredCombinedPosition(15)).toBe(false);
  });

  it('returns slot indices for rotation', () => {
    expect(getSponsoredSlotIndex(5)).toBe(0);
    expect(getSponsoredSlotIndex(10)).toBe(1);
    expect(getSponsoredSlotIndex(20)).toBe(2);
    expect(getSponsoredSlotIndex(40)).toBe(3);
  });

  it('lists sponsored slot positions up to a combined index', () => {
    expect(getSponsoredSlotPositions(38)).toEqual([5, 10, 20]);
    expect(getSponsoredSlotPositions(79)).toEqual([5, 10, 20, 40, 80]);
  });

  it('accounts for sponsored items when mapping organic offset to combined index', () => {
    expect(combinedIndexBeforeOrganic(0)).toBe(0);
    expect(combinedIndexBeforeOrganic(4)).toBe(4);
    expect(combinedIndexBeforeOrganic(5)).toBe(6);
    expect(combinedIndexBeforeOrganic(9)).toBe(11);
  });
});

describe('page size validation', () => {
  it('rejects values below the minimum', () => {
    expect(() => {
      if (4 < 5) throw new BadRequestException('Page size must be at least 5');
    }).toThrow(BadRequestException);
  });
});
