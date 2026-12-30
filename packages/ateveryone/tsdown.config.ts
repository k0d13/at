import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    builders: 'src/builders.ts',
    lambda: 'src/app/lambda.ts',
    node: 'src/app/node.ts',
    cli: 'src/cli/index.ts',
  },
  outputOptions: { comments: { jsdoc: false } },
});
