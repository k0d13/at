import { type APIWebhookEventBody, ApplicationWebhookEventType } from 'discord-api-types/v10';

type Types = typeof ApplicationWebhookEventType;
type DataOf<T, B = APIWebhookEventBody> = B extends { type: T; data: infer D } ? D : never;

// Every webhook event, by its name in discord-api-types: EntitlementCreate is entitlementCreate
export type RawEvents = { [K in keyof Types as Uncapitalize<K>]: DataOf<Types[K]> };

export const names = new Map(
  Object.entries(ApplicationWebhookEventType).map(([name, type]) => [
    type,
    (name[0]!.toLowerCase() + name.slice(1)) as keyof RawEvents,
  ]),
);
