type Class<Instance extends object = object> = abstract new (...args: any[]) => Instance;

// Track mixed classes for instanceof checks
const mixes = new WeakMap<Class, Class[]>();

// Extend the first class and copy methods and accessors from the second. Only the first constructor
// runs, so the second class cannot rely on instance fields or constructor logic
export function Mixin<First extends Class, Second extends object>(
  first: First,
  second: Class<Second>,
) {
  abstract class Mixed extends first {}

  // Stop at the first shared ancestor to avoid copying inherited members twice
  const added: Class[] = [];
  let current: Class = second;
  while (current !== first && !Object.prototype.isPrototypeOf.call(current, first)) {
    added.unshift(current);
    current = Object.getPrototypeOf(current);
  }

  for (const source of added) {
    const { constructor: _, ...members } = Object.getOwnPropertyDescriptors(source.prototype);
    Object.defineProperties(Mixed.prototype, members);

    mixes.set(source, [...(mixes.get(source) ?? []), Mixed]);
    Object.defineProperty(source, Symbol.hasInstance, { value: hasInstance, configurable: true });
  }

  // Preserve the first class's generic parameters
  return Mixed as unknown as First & Class<Second>;
}

function hasInstance(this: Class, value: unknown): boolean {
  const isInstance = Function.prototype[Symbol.hasInstance];
  if (isInstance.call(this, value)) return true;
  return mixes.get(this)?.some((mixed) => isInstance.call(mixed, value)) ?? false;
}
