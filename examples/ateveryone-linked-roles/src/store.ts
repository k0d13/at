import type { Authorization } from 'atsomeone';
import { env } from 'cloudflare:workers';

export interface Baked {
  count: number;
  /** In milliseconds */
  firstBaked?: number;
}

const { STORE: store } = env as { STORE: KVNamespace };

export async function getBaked(userId: string): Promise<Baked> {
  return (await store.get<Baked>(`baked:${userId}`, 'json')) ?? { count: 0 };
}

export async function setBaked(userId: string, baked: Baked) {
  await store.put(`baked:${userId}`, JSON.stringify(baked));
}

export async function getTokens(userId: string) {
  return store.get<Authorization.Tokens>(`tokens:${userId}`, 'json');
}

export async function setTokens(userId: string, authorization: Authorization) {
  await store.put(`tokens:${userId}`, JSON.stringify(authorization));
}
