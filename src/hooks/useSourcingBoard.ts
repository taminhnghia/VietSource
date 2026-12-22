import { useState } from 'react';
import type { ProductListing } from '../types';
import type { SourcingBoardItem } from '../components/TradeUtilitiesDrawer';

const STORAGE_KEY = 'vs_sourcing_board_v1';

function readBoard(): SourcingBoardItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SourcingBoardItem[]) : [];
  } catch {
    return [];
  }
}

function writeBoard(items: SourcingBoardItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function useSourcingBoard() {
  const [sourcingBoard, setSourcingBoard] = useState<SourcingBoardItem[]>(readBoard);

  const addItem = (product: ProductListing, qty?: number, targetUsd?: number, note?: string) => {
    setSourcingBoard((prev) => {
      const exists = prev.find((i) => i.productId === product.id);
      const next = exists
        ? prev.map((i) =>
            i.productId === product.id
              ? {
                  ...i,
                  qty: qty ?? i.qty,
                  targetPriceUsd: targetUsd ?? i.targetPriceUsd,
                  note: note ?? i.note,
                }
              : i,
          )
        : [
            ...prev,
            {
              productId: product.id,
              title: product.title,
              supplierName: product.supplierName,
              supplierProvince: product.supplierProvince,
              imageUrl: product.imageUrl,
              unit: product.unit,
              hsCode: product.hsCode,
              qty: qty ?? product.moq,
              targetPriceUsd: targetUsd ?? product.tier1PriceUsd,
              note: note ?? '',
            },
          ];
      writeBoard(next);
      return next;
    });
  };

  const updateItem = (productId: string, patch: Partial<SourcingBoardItem>) => {
    setSourcingBoard((prev) => {
      const next = prev.map((i) => (i.productId === productId ? { ...i, ...patch } : i));
      writeBoard(next);
      return next;
    });
  };

  const removeItem = (productId: string) => {
    setSourcingBoard((prev) => {
      const next = prev.filter((i) => i.productId !== productId);
      writeBoard(next);
      return next;
    });
  };

  const clearBoard = () => {
    setSourcingBoard([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  return {
    sourcingBoard,
    addItem,
    updateItem,
    removeItem,
    clearBoard,
  };
}
