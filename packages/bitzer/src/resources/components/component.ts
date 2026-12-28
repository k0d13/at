import type { APIMessageComponent } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';

export namespace Component {
  export type Data = APIMessageComponent;
}

// Also what a type of component that Bitzer does not know yet is given as
export class Component<D extends Component.Data = Component.Data> {
  readonly client: Client;
  readonly '~data': D;

  constructor(client: Client, data: D) {
    this.client = client;
    this['~data'] = data;
  }

  // As Discord sent it, so it can be sent again
  toJSON() {
    return this['~data'];
  }

  get type(): D['type'] {
    return this['~data'].type;
  }

  // Its place in the message, unlike the custom id of ones that can be used
  get id() {
    return this['~data'].id;
  }

  get '~children'(): Component[] {
    return [];
  }
}
