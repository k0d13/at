import { GatewayDispatchEvents, type GatewayDispatchPayload } from 'discord-api-types/v10';

type Dispatches = typeof GatewayDispatchEvents;
type DataOf<Name, Payload = GatewayDispatchPayload> = Payload extends {
  t: infer Type;
  d: infer Data;
}
  ? Name extends Type
    ? Data
    : never
  : never;

// Every event Discord sends, by its name in discord-api-types: MessageCreate is messageCreate
export type RawEvents = {
  [Name in keyof Dispatches as Uncapitalize<Name>]: DataOf<Dispatches[Name]>;
};

export const names = new Map(
  Object.entries(GatewayDispatchEvents).map(([name, type]) => [
    type,
    (name[0]!.toLowerCase() + name.slice(1)) as keyof RawEvents,
  ]),
);
