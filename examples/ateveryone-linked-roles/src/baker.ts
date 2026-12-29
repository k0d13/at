import { OAuth2 } from '@atsomeone/http/oauth2';
import {
  BooleanRequirement,
  DateRequirement,
  Event,
  IntegerRequirement,
  LinkedRole,
} from 'ateveryone';
import { type Baked, getBaked, setTokens } from './store.ts';

export class Baker extends LinkedRole {
  platform = 'Biscuit Club';
  requirements = {
    cookies: new IntegerRequirement({ name: 'Cookies', description: 'Cookies baked, at least' }),
    firstBaked: new DateRequirement({
      name: 'Days baking',
      description: 'Days since their first cookie, at least',
    }),
    master: new BooleanRequirement({ name: 'Master', description: 'Has baked 10 cookies' }),
  };

  static values({ count, firstBaked }: Baked): LinkedRole.Values<Baker> {
    return {
      cookies: count,
      firstBaked: firstBaked === undefined ? undefined : new Date(firstBaked),
      master: count >= 10,
    };
  }
}

/** Someone logged in, from the link Discord shows them on the role. */
export class Link extends Event<OAuth2> {
  readonly name = OAuth2.Events.Authorize;

  async run(...[user, authorization]: Event.Args<Link>) {
    // To set it again later, when they have baked more
    await setTokens(user.id, authorization);
    await Baker.set(authorization, Baker.values(await getBaked(user.id)), user.username);
  }
}
