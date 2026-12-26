# Family game shelf

The page at games.teachey.org. Each game has its own folder, and `games.js` lists the games on the shelf. The instructions for adding one are at the top of `games.js`.

Everything in this repository can be read by anybody. Keep out full names, birthdays, addresses, schools and photographs of people.

## Link previews

When a game link is posted on social media, the site shows the picture `social.jpg` (1200 by 630) from that game's folder.
After you replace a game's `index.html`, run `node tools/social.mjs` to put the preview tags back. The short descriptions are in `tools/social.json`.
