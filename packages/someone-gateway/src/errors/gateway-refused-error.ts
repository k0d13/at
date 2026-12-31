import { SomeoneError } from 'atsomeone';

/** Discord refused the gateway connection, such as for an invalid token. */
export class GatewayRefusedError extends SomeoneError {
  constructor(
    readonly data: {
      shardId: number;
      shardCount: number;
      intents: number;
      closeCode: number;
      reason: string;
    },
  ) {
    super(
      `Discord rejected the gateway connection for shard ${data.shardId} with code ${data.closeCode} (${data.reason})`,
    );
  }
}
