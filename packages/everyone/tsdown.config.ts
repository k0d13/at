import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    builders: 'src/builders.ts',
    lambda: 'src/hosts/lambda.ts',
    node: 'src/hosts/node.ts',
    cli: 'src/cli/index.ts',
  },
  outputOptions: { comments: { jsdoc: false } },
});
