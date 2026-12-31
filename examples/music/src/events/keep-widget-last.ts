import { Gateway } from '@atsomeone/gateway';
import { Event } from 'ateveryone';
import { widgets } from '../widget.ts';

export class KeepWidgetLast extends Event<Gateway> {
  readonly name = Gateway.Events.MessageCreate;

  run(...[message]: Event.Args<KeepWidgetLast>) {
    widgets.get(message.channelId)?.moveBelow(message.id);
  }
}
