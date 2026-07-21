export interface ProductCursor {
  createdAt: string;
  id: string;
}

export function encodeCursor(cursor: ProductCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

export function decodeCursor(raw: string): ProductCursor {
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as ProductCursor;
    if (!parsed.createdAt || !parsed.id) {
      throw new Error('Invalid cursor');
    }
    return parsed;
  } catch {
    throw new Error('Invalid cursor format');
  }
}

export function isSponsoredCombinedPosition(oneIndexed: number): boolean {
  if (oneIndexed < 5) {
    return false;
  }

  let slot = 5;
  while (slot <= oneIndexed) {
    if (slot === oneIndexed) {
      return true;
    }
    slot *= 2;
  }

  return false;
}

export function getSponsoredSlotIndex(oneIndexedPosition: number): number {
  let slotIndex = 0;
  let slot = 5;

  while (slot <= oneIndexedPosition) {
    if (slot === oneIndexedPosition) {
      return slotIndex;
    }
    slotIndex += 1;
    slot *= 2;
  }

  return -1;
}

/** 0-based combined-list index where the next organic item (at organicOffset) is placed. */
export function combinedIndexBeforeOrganic(organicOffset: number): number {
  let combined = 0;
  let organicPlaced = 0;

  while (organicPlaced < organicOffset) {
    const oneIndexed = combined + 1;
    if (isSponsoredCombinedPosition(oneIndexed)) {
      combined += 1;
    } else {
      organicPlaced += 1;
      combined += 1;
    }
  }

  return combined;
}

export function getSponsoredSlotPositions(upToIndex: number): number[] {
  const positions: number[] = [];
  let slot = 5;
  while (slot <= upToIndex + 1) {
    positions.push(slot);
    slot *= 2;
  }
  return positions;
}
