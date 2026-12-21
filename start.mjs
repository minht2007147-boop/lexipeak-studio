import { spawn } from 'node:child_process';
import path from 'node:path';

const port = process.env.PORT || '8080';
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const standaloneDir = path.resolve('./.next/standalone');
const serverScript = path.join(standaloneDir, 'server.js');

console.log(`LexiPeak Practice Studio listening on http://${host}:${port}`);

const child = spawn(process.execPath, [serverScript], {
  cwd: standaloneDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: port,
    HOSTNAME: host,
    NODE_ENV: 'production',
  },
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
