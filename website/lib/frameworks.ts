/** Each has docs of its own, in the folder of `content` with its name. */
export const frameworks = {
  someone: {
    title: '@someone',
    tagline: 'Talks to Discord',
    keywords: [
      'atsomeone',
      'discord api',
      'discord bot',
      'discord gateway',
      'discord interactions',
      'discord.js',
      'serverless',
      'typescript',
    ],
  },
  everyone: {
    title: '@everyone',
    tagline: 'What your bot does',
    keywords: [
      'ateveryone',
      'discord bot',
      'discord bot framework',
      'discord buttons',
      'discord.js',
      'serverless',
      'slash commands',
      'typescript',
    ],
  },
} as const;

export type Name = keyof typeof frameworks;

export const names = Object.keys(frameworks) as Name[];

export function isName(name: string | undefined): name is Name {
  return names.some((one) => one === name);
}
