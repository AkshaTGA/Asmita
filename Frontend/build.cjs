const path = require('path');
const { spawnSync } = require('child_process');

const polyfill = path.resolve(__dirname, 'crypto-polyfill.cjs');
const existingOpts = process.env.NODE_OPTIONS ? `${process.env.NODE_OPTIONS} ` : '';
const viteBin = path.join(path.dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');

const result = spawnSync(process.execPath, [viteBin, 'build', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: `${existingOpts}--require "${polyfill}"`,
  },
});

process.exit(result.status ?? 1);
