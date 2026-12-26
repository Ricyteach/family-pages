// Adds the link-preview tags (the picture, title and text shown when a link is posted) to every game page and the shelf.
// Run "node tools/social.mjs" after a game's index.html is replaced. It is safe to run again. The picture is FOLDER/social.jpg, 1200 by 630.
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), site = 'https://games.teachey.org/';
const window = {}; new Function('window', fs.readFileSync(root + '/games.js', 'utf8'))(window);
const LINES = JSON.parse(fs.readFileSync(root + '/tools/social.json', 'utf8'));
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pages = [{ title: 'The Game Shelf', folder: '' }, ...window.GAMES];
for (const g of pages) {
  const dir = path.join(root, g.folder), f = dir + '/index.html', pic = dir + '/social.jpg';
  if (!fs.existsSync(f) || !fs.existsSync(pic)) { console.log('skipped, no picture:', g.title); continue; }
  const url = site + (g.folder ? g.folder + '/' : ''), text = LINES[g.folder || 'shelf'] || g.about, v = createHash('sha1').update(fs.readFileSync(pic)).digest('hex').slice(0, 8), img = url + 'social.jpg?v=' + v;
  const m = (k, n, c) => `<meta ${k}="${n}" content="${esc(c)}">`;
  const block = ['<!--social-->', m('property', 'og:type', 'website'), m('property', 'og:site_name', 'The Game Shelf'), m('property', 'og:title', g.title), m('property', 'og:description', text), m('property', 'og:url', url), m('property', 'og:image', img), m('property', 'og:image:type', 'image/jpeg'), m('property', 'og:image:width', '1200'), m('property', 'og:image:height', '630'), m('property', 'og:image:alt', 'Picture for ' + g.title), m('name', 'twitter:card', 'summary_large_image'), m('name', 'twitter:title', g.title), m('name', 'twitter:description', text), m('name', 'twitter:image', img), '<!--/social-->'].join('\n');
  let t = fs.readFileSync(f, 'utf8').replace(/\n?<!--social-->[\s\S]*?<!--\/social-->/, '');
  const at = t.search(/<meta charset="utf-8">/i); if (at < 0) throw new Error('no charset tag in ' + f);
  const e = at + '<meta charset="utf-8">'.length; t = t.slice(0, e) + '\n' + block + t.slice(e); fs.writeFileSync(f, t); console.log('tagged:', g.title);
}
