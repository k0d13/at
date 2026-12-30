export interface Item {
  name: string;
  emoji: string;
  price: number;
  shelf: 'Breads' | 'Cakes';
}

export const items: Item[] = [
  { name: 'Baguette', emoji: '🥖', price: 5, shelf: 'Breads' },
  { name: 'Croissant', emoji: '🥐', price: 8, shelf: 'Breads' },
  { name: 'Pretzel', emoji: '🥨', price: 10, shelf: 'Breads' },
  { name: 'Cupcake', emoji: '🧁', price: 12, shelf: 'Cakes' },
  { name: 'Shortcake', emoji: '🍰', price: 20, shelf: 'Cakes' },
  { name: 'Birthday cake', emoji: '🎂', price: 45, shelf: 'Cakes' },
];
