import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createHighlighter } from 'shiki';
import { JsonLd } from '@/components/json-ld';
import { Wordmark } from '@/components/logo';
import { Mention, withMentions } from '@/components/mention';
import { frameworks, type Name, names } from '@/lib/frameworks';
import { createMetadata, siteName, siteUrl } from '@/lib/site';
import { homeImage } from '@/lib/source';

const SOMEONE_EXAMPLE = `const { InteractionCreate } = Interactions.Events;

client.on(InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'hug') {
    const who = interaction.options.get(
      'who',
      ApplicationCommandOptionType.User,
      true,
    );
    await interaction.reply(\`\${interaction.user} hugs \${who}\`);
  }
});`;

const EVERYONE_EXAMPLE = `class Hug extends Command {
  name = 'hug';
  description = 'Hug someone';
  override options = {
    who: new UserOption({ description: 'Who', required: true }),
  };

  async run(
    interaction: Command.Interaction<Hug>,
    { who }: Command.Options<Hug>,
  ) {
    await interaction.reply(\`\${interaction.user} hugs \${who}\`);
  }
}`;

const halves = [
  {
    name: 'someone',
    background: 'bg-(--someone)',
    description: 'Talks to Discord. A client, and a class for everything Discord sends.',
    code: SOMEONE_EXAMPLE,
  },
  {
    name: 'everyone',
    background: 'bg-(--everyone)',
    description: 'What your bot does. A class for each command, button and event.',
    code: EVERYONE_EXAMPLE,
  },
] satisfies { name: Name; background: string; description: string; code: string }[];

const comparison = [
  ['You write', 'Listeners, with client.on', 'A class for each command, button and event'],
  ['Commands', 'Registered from your own code', 'Registered with ateveryone deploy'],
  ['Buttons and modals', 'Matched by you, by custom id', 'Matched for you, with typed state'],
  ['Runs on', 'Workers, Vercel, Bun, Deno and Node', 'The same, on an @someone client'],
  ['Good for', 'Scripts, small bots, your own framework', 'Bots with more than a few commands'],
];

const highlighter = await createHighlighter({ themes: ['github-dark'], langs: ['ts'] });

const description =
  'Make Discord bots in TypeScript, serverless or on a server. @someone is a typed Discord API client, and @everyone makes each command and button a class.';

export const metadata: Metadata = {
  ...createMetadata({
    title: 'Discord bot frameworks for TypeScript - @someone and @everyone',
    description,
    url: '/',
    image: homeImage.url,
  }),
  keywords: [...new Set(names.flatMap((name) => frameworks[name].keywords))],
};

function Example({ code }: { code: string }) {
  const html = highlighter.codeToHtml(code, {
    lang: 'ts',
    theme: 'github-dark',
    colorReplacements: { '#24292e': 'transparent' },
  });

  return (
    <div
      className="overflow-x-auto rounded-xl bg-(--ink) p-5 text-[13px] leading-6 lg:min-h-[25rem]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function HomePage() {
  return (
    <div>
      <JsonLd
        data={{
          '@type': 'WebSite',
          name: siteName,
          alternateName: ['atsomeone', 'ateveryone'],
          description,
          url: siteUrl.href,
        }}
      />
      <section className="mx-auto w-full max-w-[76rem] space-y-3 px-4 py-12 sm:px-6 lg:px-10 lg:py-14">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Two Discord frameworks for TypeScript
        </h1>
        <p className="max-w-2xl text-lg text-fd-muted-foreground">
          Serverless first, and just as happy on a server. Pick the one that suits your bot.
        </p>
      </section>

      <section className="grid text-(--ink) lg:grid-cols-2">
        {halves.map(({ name, background, description, code }) => (
          <div
            key={name}
            className={`flex min-w-0 flex-col px-4 py-12 sm:px-6 lg:px-10 lg:py-16 ${background} ${name === 'someone' ? 'lg:items-end' : ''}`}
          >
            <div className="flex w-full min-w-0 flex-col gap-7 lg:max-w-[33rem]">
              <h2>
                <Wordmark name={name} className="h-16 max-w-full sm:h-20" />
              </h2>
              <p className="text-lg font-medium lg:min-h-14">{description}</p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/${name}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-(--ink) px-5 font-medium text-white transition-opacity hover:opacity-85"
                >
                  Read the docs <ArrowRight className="size-4" />
                </Link>
                <Link
                  href={`/${name}/quickstart`}
                  className="inline-flex min-h-11 items-center rounded-full border-2 border-(--ink) px-5 font-medium transition-colors hover:bg-(--ink)/10"
                >
                  Quickstart
                </Link>
              </div>
              <Example code={code} />
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto w-full max-w-[76rem] space-y-8 px-4 py-16 sm:px-6 lg:px-10">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight">Which one to use</h2>
          <p className="text-fd-muted-foreground">
            Both bots above do the same thing. You can start with <Mention name="someone" /> and add{' '}
            <Mention name="everyone" /> later, as the client stays the same.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left">
            <thead>
              <tr className="border-b">
                <td />
                <th scope="col" className="py-3 pe-6 font-semibold">
                  <Mention name="someone" />
                </th>
                <th scope="col" className="py-3 font-semibold">
                  <Mention name="everyone" />
                </th>
              </tr>
            </thead>
            <tbody>
              {comparison.map(([label, one, other]) => (
                <tr key={label} className="border-b align-top">
                  <th scope="row" className="py-3 pe-6 font-normal text-fd-muted-foreground">
                    {label}
                  </th>
                  <td className="py-3 pe-6">{withMentions(one)}</td>
                  <td className="py-3">{withMentions(other)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-[76rem] flex-wrap justify-between gap-4 px-4 py-8 text-sm text-fd-muted-foreground sm:px-6 lg:px-10">
          <p>Both are early, and anything can change.</p>
          <Link href="/llms-full.txt" className="hover:text-fd-foreground">
            For language models
          </Link>
        </div>
      </footer>
    </div>
  );
}
