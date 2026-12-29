/** Each has docs of its own, in the folder of `content` with its name. */
export const frameworks = {
  someone: { title: '@someone', tagline: 'Talks to Discord' },
  everyone: { title: '@everyone', tagline: 'What your bot does' },
} as const;

export type Name = keyof typeof frameworks;

export const names = Object.keys(frameworks) as Name[];

export function isName(name: string | undefined): name is Name {
  return names.some((one) => one === name);
}
