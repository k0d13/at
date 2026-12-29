import { type APIWebhookEventBody, ApplicationWebhookEventType } from 'discord-api-types/v10';

type Types = typeof ApplicationWebhookEventType;
type DataOf<Type, Body = APIWebhookEventBody> = Body extends { type: Type; data: infer Data }
  ? Data
  : never;

// Every webhook event, by its name in discord-api-types: EntitlementCreate is entitlementCreate
export type RawEvents = { [Name in keyof Types as Uncapitalize<Name>]: DataOf<Types[Name]> };

export const names = new Map(
  Object.entries(ApplicationWebhookEventType).map(([name, type]) => [
    type,
    (name[0]!.toLowerCase() + name.slice(1)) as keyof RawEvents,
  ]),
);
