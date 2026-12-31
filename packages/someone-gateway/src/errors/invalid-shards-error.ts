import { SomeoneError } from 'atsomeone';

/** The shard list is empty, repeats an ID or has an ID outside the shard count. */
export class InvalidShardsError extends SomeoneError {
  constructor(readonly data: { ids: readonly number[]; count: number }) {
    super(
      `Invalid shard IDs [${data.ids.join(', ')}]. Expected at least one unique integer from 0 to ${data.count - 1}`,
    );
  }
}
