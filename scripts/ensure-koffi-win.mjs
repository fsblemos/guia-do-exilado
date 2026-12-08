// Usage: npm run koffi:win (runs before every dist script).
// npm only installs koffi's native binary for the current OS, so a build made on Linux/WSL
// would ship without the Windows one and the PoB worker would crash on start.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const pkgName = '@koromix/koffi-win32-x64';
const koffiVersion = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/koffi/package.json'), 'utf8')).version;
const binary = path.join(root, 'node_modules', pkgName, 'win32_x64', 'koffi.node');

let installed = '';
try {
  installed = JSON.parse(fs.readFileSync(path.join(root, 'node_modules', pkgName, 'package.json'), 'utf8')).version;
} catch {
  /* not installed */
}

if (installed === koffiVersion && fs.existsSync(binary)) {
  console.log(`${pkgName}@${koffiVersion} ok`);
} else {
  console.log(`Installing ${pkgName}@${koffiVersion} (found: ${installed || 'none'})`);
  execFileSync('npm', ['install', '--no-save', '--force', `${pkgName}@${koffiVersion}`], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (!fs.existsSync(binary)) {
    console.error(`ERROR: ${binary} is still missing.`);
    process.exit(1);
  }
}
