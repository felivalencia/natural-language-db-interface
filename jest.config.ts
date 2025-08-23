import type { Config } from 'jest';

const config: Config = {
  moduleNameMapper: {
    './controllers/(.*).js': './controllers/$1.ts',
    '../starwars-schema.js': '../starwars-schema.ts',
  },
};

export default config;
