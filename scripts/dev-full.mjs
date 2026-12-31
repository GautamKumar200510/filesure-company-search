import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const server = spawn(process.execPath, ['server/index.ts'], {
  stdio: 'inherit',
  env: { ...process.env },
});

const client = spawn(npmCmd, ['run', 'dev'], {
  stdio: 'inherit',
  shell: isWin,
  env: { ...process.env },
});

function shutdown() {
  server.kill('SIGINT');
  client.kill('SIGINT');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.on('exit', (code) => {
  if (code && code !== 0) {
    client.kill('SIGINT');
    process.exit(code);
  }
});

client.on('exit', (code) => {
  server.kill('SIGINT');
  process.exit(code ?? 0);
});
