import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.join(__dirname, '..');

/**
 * Keep only the lines that identify a build (`tree=` and `angular=`); `head=` and any other
 * line are informative.
 *
 * :param text: Output of tools/tree-stamp.js or the contents of a `.build-stamp` file.
 */
export function comparableStamp(text: string): string {
  return text
    .split('\n')
    .filter((line) => line.startsWith('tree=') || line.startsWith('angular='))
    .join('\n');
}

/** Stamp of the current tree (front sources, build configuration and installed @angular/core). */
export function currentStamp(): string {
  return comparableStamp(execFileSync('node', ['tools/tree-stamp.js'], { cwd: ROOT }).toString());
}

/**
 * Fail unless a build stamp matches the current tree. Builds written by tools/build-dist.sh and
 * tools/build-prerender.sh carry the stamp of the tree they were made from; a green run on an
 * older build would compare the old front with the old references.
 *
 * :param stamp: Contents of the build's `.build-stamp`, or null when it has none.
 * :param label: What was checked, for the message (e.g. `.dist`).
 * :param rebuild: Command that rebuilds it (e.g. `npm run build:dist`).
 */
export function assertFreshBuild(stamp: string | null, label: string, rebuild: string): void {
  const built = stamp === null ? '' : comparableStamp(stamp);
  const current = currentStamp();
  if (built !== current) {
    throw new Error(
      `${label} is stale or has no build stamp: it was not built from the current tree ` +
        `(src, angular.json, package*.json or @angular/core changed). Rebuild it: ${rebuild}\n` +
        `build:   ${built.replace(/\n/g, ' ') || '(no stamp)'}\n` +
        `current: ${current.replace(/\n/g, ' ')}`,
    );
  }
}
