import { GatewayDispatchEvents, type GatewayDispatchPayload } from 'discord-api-types/v10';

type Dispatches = typeof GatewayDispatchEvents;
type DataOf<T, P = GatewayDispatchPayload> = P extends { t: infer U; d: infer D }
  ? T extends U
    ? D
    : never
  : never;

// Every event Discord sends, by its name in discord-api-types: MessageCreate is messageCreate
export type RawEvents = { [K in keyof Dispatches as Uncapitalize<K>]: DataOf<Dispatches[K]> };

export const names = new Map(
  Object.entries(GatewayDispatchEvents).map(([name, type]) => [
    type,
    (name[0]!.toLowerCase() + name.slice(1)) as keyof RawEvents,
  ]),
);
