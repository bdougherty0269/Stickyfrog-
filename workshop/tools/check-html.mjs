import {readFileSync, existsSync} from 'node:fs';
import {resolve, dirname, sep} from 'node:path';
import {Script} from 'node:vm';
import {spawnSync} from 'node:child_process';

// Parse only. Never execute application code or contact its external imports.
export function checkHTML(file) {
  const html = readFileSync(file, 'utf8'), root = dirname(resolve(file));
  if (!/<html\b/i.test(html) || !/<\/html>/i.test(html)) throw Error('Missing HTML document');
  let count = 0;
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const [, attributes, source] = match;
    const src = attributes.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    const type = attributes.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1].toLowerCase();
    if (src) {
      if (!/^(https?:)?\/\//.test(src[1])) {
        const target = resolve(root, src[1].split(/[?#]/)[0]);
        if (!target.startsWith(root + sep) || !existsSync(target)) throw Error('Missing or escaping local script');
      }
      continue;
    }
    if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) continue;
    if (type === 'module') {
      const result = spawnSync(process.execPath, ['--input-type=module', '--check'], {input: source, encoding: 'utf8'});
      if (result.status !== 0) throw Error('Inline module syntax failed: ' + result.stderr);
    } else new Script(source, {filename: file + ':inline-script-' + count});
    count++;
  }
  if (!count) throw Error('No inline application script found');
  return {file, inline_scripts_parsed: count};
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  for (const file of process.argv.slice(2)) console.log(JSON.stringify(checkHTML(file)));
}
