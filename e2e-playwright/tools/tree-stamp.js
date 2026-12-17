// Fingerprint of the tree a build was made from (E2E only).
// Usage: node tools/tree-stamp.js            prints the stamp of the current tree;
//        node tools/tree-stamp.js --head     adds the git HEAD (informative, never compared).
// Lines: `tree=<sha256 of the contents of the inputs>` and `angular=<@angular/core version>`.
// The inputs are the front sources and build configuration, tracked or untracked (so an
// uncommitted edit changes the stamp, and a commit that only touches e2e-playwright does not),
// plus the installed @angular/core. tools/build-dist.sh and tools/build-prerender.sh write it
// next to their output; global-setup.ts and tests/prerender.spec.ts compare it with this one.
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..', '..');
const INPUTS = [
  'src', 'angular.json', 'package.json', 'package-lock.json', 'server.ts', 'prerender-routes.txt',
  'tsconfig.json', 'tsconfig.app.json', 'tsconfig.server.json', 'tsconfig.spec.json',
  'webpack.server.config.js', 'universal-webpack.server.config.js', 'scripts',
  'browserslist', '.browserslistrc', 'proxy.conf.json',
];

/**
 * Hash the path and contents of every tracked or untracked (not ignored) input file.
 *
 * @returns {string} Hex sha256.
 */
function treeHash() {
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...INPUTS], {
    cwd: REPO, maxBuffer: 64 * 1024 * 1024,
  }).toString('utf8').split('\0').filter(Boolean);
  const hash = crypto.createHash('sha256');
  for (const file of [...new Set(listed)].sort()) {
    const full = path.join(REPO, file);
    if (!fs.existsSync(full)) continue; // deleted in the working tree
    hash.update(`${file}\0`).update(fs.readFileSync(full)).update('\0');
  }
  return hash.digest('hex');
}

const angular = require(path.join(REPO, 'node_modules/@angular/core/package.json')).version;
const lines = [`tree=${treeHash()}`, `angular=${angular}`];
if (process.argv.includes('--head')) {
  lines.push(`head=${execFileSync('git', ['rev-parse', 'HEAD'], { cwd: REPO }).toString().trim()}`);
}
console.log(lines.join('\n'));
