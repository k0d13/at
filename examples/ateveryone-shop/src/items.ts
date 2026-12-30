export interface Item {
  name: string;
  emoji: string;
  price: number;
  /** Coins earned by selling one item. */
  sellPrice: number;
  shelf: 'Breads' | 'Cakes';
}

export const items: Item[] = [
  { name: 'Baguette', emoji: '🥖', price: 5, sellPrice: 2, shelf: 'Breads' },
  { name: 'Croissant', emoji: '🥐', price: 8, sellPrice: 4, shelf: 'Breads' },
  { name: 'Pretzel', emoji: '🥨', price: 10, sellPrice: 5, shelf: 'Breads' },
  { name: 'Cupcake', emoji: '🧁', price: 12, sellPrice: 6, shelf: 'Cakes' },
  { name: 'Shortcake', emoji: '🍰', price: 20, sellPrice: 10, shelf: 'Cakes' },
  { name: 'Birthday cake', emoji: '🎂', price: 45, sellPrice: 22, shelf: 'Cakes' },
];
