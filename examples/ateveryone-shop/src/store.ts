import { env } from 'cloudflare:workers';

export interface Bag {
  coins: number;
  /** How many of each item, by its name */
  items: Record<string, number>;
}

const { STORE: store } = env as { STORE: KVNamespace };

export async function getBag(userId: string): Promise<Bag> {
  return (await store.get<Bag>(`bag:${userId}`, 'json')) ?? { coins: 50, items: {} };
}

export async function setBag(userId: string, bag: Bag) {
  await store.put(`bag:${userId}`, JSON.stringify(bag));
}
