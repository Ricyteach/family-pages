// The speech core. The recorder (Node) and the live voice (a worker in the browser) both use this file, so that a
// recorded line and a prepared line by the same actor are pronounced and delivered in the same way.
import { VOICES } from './voicetable.js';
import { SAY, CONTEXT, FRENCH, FR } from './sayings.js';
export const RATE = 24000;
// The symbols that the speech model knows, with their numbers.
export const VOCAB = {";":1,":":2,",":3,".":4,"!":5,"?":6,"\u2014":9,"…":10,"\"":11,"(":12,")":13,"“":14,"”":15," ":16,"\u0303":17,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"ꭧ":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ɕ":77,"ç":78,"ɖ":80,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɟ":90,"ɡ":92,"ɥ":99,"ɨ":101,"ɪ":102,"ʝ":103,"ɯ":110,"ɰ":111,"ŋ":112,"ɳ":113,"ɲ":114,"ɴ":115,"ø":116,"ɸ":118,"θ":119,"œ":120,"ɹ":123,"ɾ":125,"ɻ":126,"ʁ":128,"ɽ":129,"ʂ":130,"ʃ":131,"ʈ":132,"ʧ":133,"ʊ":135,"ʋ":136,"ʌ":138,"ɣ":139,"ɤ":140,"χ":142,"ʎ":143,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ʰ":162,"ʲ":164,"↓":169,"→":171,"↗":172,"↘":173,"ᵻ":177};
export const hash = s => { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) ^ c) >>> 0; } return a.toString(36) + b.toString(36); };
// The words of a line in one standard form, so that a change of spacing or quotation marks is not a change of words.
export const plain = t => String(t ?? '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, ', ').replace(/\u2026/g, '...').replace(/[*_~#<>|\\^{}[\]]/g, ' ').replace(/\s+/g, ' ').trim();
export const speakable = t => /[\p{L}\p{N}]/u.test(plain(t));
// ---- Voices
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const h0 = s => { let a = 7; for (const c of s) a = (a * 31 + c.charCodeAt(0)) >>> 0; return a; };
const POOL = { f: ['af_heart', 'af_bella', 'bf_emma', 'af_kore', 'af_sarah', 'af_aoede', 'bf_isabella', 'af_nova'], m: ['am_michael', 'am_fenrir', 'am_puck', 'bm_george', 'bm_fable', 'am_onyx', 'bm_lewis', 'am_echo'] };
// An actor who is not in the table (one added later) still gets a voice of the right sort, always the same one.
export function voiceOf(a) {
  const id = a ? a.id : 'narrator'; if (Object.hasOwn(VOICES, id)) return VOICES[id]; const child = a.age && a.age < 16, L = POOL[a.sex === 'm' && !child ? 'm' : 'f'], h = h0(id), x = L[h % L.length], y = L[(h >> 4) % (L.length - 1)], z = y === x ? L[L.length - 1] : y, v = a.v || {};
  return { mix: { [x]: .62, [z]: .38 }, lang: x[0], p: child ? 1.1 + (15 - lim(a.age, 7, 15)) * .012 + (a.sex === 'm' ? -.02 : 0) : lim(1 + ((v.p || 1) - (a.sex === 'm' ? .85 : 1)) * .16, .93, 1.08), r: lim(.94 + ((v.r || 1) - 1) * .5, .82, 1.1) };
}
// Everything that changes the sound of a line except its loudness, which is set when it is played.
const FEEL = { joyful: [1.02, 1.05], happy: [1.01, 1.02], angry: [.99, 1.05], sad: [.98, .9], afraid: [1.03, 1.07], surprised: [1.03, 1.04], tender: [1, .94], menacing: [.965, .88], solemn: [.985, .92], sleepy: [.975, .84], sly: [.99, .95], bored: [.98, .92], worried: [1.015, 1.03], stern: [.985, .97], proud: [.995, .96], wonder: [1.01, .93], disgusted: [.985, .98], confused: [1.01, .97] };
export const liftOf = size => lim((1 - (size || 1)) * .35, -.05, .12);
export function delivery(a, s, size) {
  const v = voiceOf(a), F = FEEL[s && s.feel] || [1, 1], lift = v.child ? 0 : liftOf(size), n = plain(s && s.text).length; let p = v.p * F[0] * (1 + lift), r = v.r * F[1] * [.86, 1, 1.14][s && s.spd != null ? s.spd : 1]; 
  if (FRENCH.test(plain(s && s.text))) r *= .88; // the French scene is easier to follow a little slower
  p = Math.round(p * 500) / 500; r = Math.round(r * 200) / 200; return { mix: v.mix, lang: v.lang, p, r: lim(r, .62, 1.35) };
}
export const gainOf = s => [.6, .85, 1][s && s.vol != null ? s.vol : 1];
// The name under which a line is kept: exact (words, voice and delivery) and loose (words and voice only).
export const looseKey = (id, text) => id + '.' + hash(plain(text).toLowerCase());
export const exactKey = (id, s, size) => looseKey(id, s.text) + '.' + (s.feel || 'calm').slice(0, 4) + (s.spd ?? 1) + (Math.abs(liftOf(size)) > .001 ? 's' + Math.round(liftOf(size) * 100) : '');
// ---- Words to sounds
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TEN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function number(n) { if (n < 20) return NUM[n]; if (n < 100) return TEN[n / 10 | 0] + (n % 10 ? ' ' + NUM[n % 10] : ''); if (n < 1000) return NUM[n / 100 | 0] + ' hundred' + (n % 100 ? ' and ' + number(n % 100) : ''); if (n < 1e6) return number(n / 1000 | 0) + ' thousand' + (n % 1000 ? ' ' + number(n % 1000) : ''); return String(n).split('').map(d => NUM[+d]).join(' '); }
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }, nth = n => number(n).replace(/[a-z]+$/, w => ORD[w] || (w.endsWith('y') ? w.slice(0, -1) + 'ieth' : w + 'th'));
const year = n => n >= 1100 && n < 2000 ? number(n / 100 | 0) + (n % 100 ? (n % 100 < 10 ? ' oh ' : ' ') + number(n % 100) : ' hundred') : number(n);
export function wordsOf(t) {
  t = ' ' + plain(t) + ' '; for (const [re, w] of CONTEXT) t = t.replace(re, w);
  t = t.replace(/\b[A-Z][A-Z']+\b/g, w => /[AEIOUY]/.test(w) && !/^(TV|USA|UK)$/.test(w) ? w[0] + w.slice(1).toLowerCase() : w); // capitals would be spelled out
  return t.replace(/\bM(?:r|R)\.?(?= )/g, 'Mister').replace(/\bM(?:rs|RS)\.?(?= )/g, 'Missus').replace(/\bNo\. ?(?=\d)/g, 'Number ').replace(/(?<![A-Z]\.)\b(?:[A-Z]\.){3}(?![A-Z]\.)/g, m => m.replace(/\./g, ' ').trim().replace(/A/g, '\u0002ˈeɪ\u0002')).replace(/\b(\d+)s\. (\d+)d\.?/g, (m, a, b) => `${number(+a)} shilling${+a === 1 ? '' : 's'} and ${number(+b)}pence`).replace(/\b(\d+)s\.(?= |$)/g, (m, a) => `${number(+a)} shilling${+a === 1 ? '' : 's'}.`).replace(/\b(\d)(\d)(\d)B\b/g, (m, a, b, c) => `${NUM[+a]} ${NUM[+b]} ${NUM[+c]} B`).replace(/\bMs\.(?= )/g, 'Miz').replace(/\bDr\.(?= )/g, 'Doctor').replace(/\bSt\.(?= [A-Z])/g, 'Saint').replace(/&/g, ' and ').replace(/(\d),(?=\d{3})/g, '$1').replace(/\u00a3(\d+)/g, (m, a) => `${number(+a)} pound${+a === 1 ? '' : 's'}`).replace(/\$(\d+)\.(\d\d)\b/g, (m, a, b) => `${number(+a)} dollars and ${number(+b)} cents`).replace(/\$(\d+)/g, (m, a) => `${number(+a)} dollar${+a === 1 ? '' : 's'}`).replace(/\b(\d{1,2}):00\b/g, (m, a) => number(+a) + " o'clock").replace(/\b(\d{1,2}):(\d\d)\b/g, (m, a, b) => `${number(+a)} ${+b < 10 ? 'oh ' : ''}${number(+b)}`).replace(/\b(\d+)(st|nd|rd|th)\b/g, (m, a) => nth(+a)).replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})\b(?!:)/g, (m, a, b) => a + ' ' + nth(+b)).replace(/\b\d{4}\b/g, m => year(+m)).replace(/\d+/g, m => number(+m))
    .replace(/(^|[^A-Za-z])'(?!(?:tis|twas|twere|twill|twould|em|ere|til|cause|bout|gainst|gan|umble|umblest|ll|d|s|re|ve|t|scape|neath)\b)(?=[A-Za-z])/gi, '$1').replace(/([.,!?;:])'(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
}
const UNVOICED = /[ptkfθ]$/, HISS = /[szʃʒʧʤ]$|tʃ$|dʒ$/;
// British sounds from the American entry, where the list does not give both.
const toGB = p => p.replace(/æ/g, 'a').replace(/oʊ/g, 'əʊ').replace(/ɚ(?=[aeiouæɑɒɔəɛɪʊʌ])/g, 'əɹ').replace(/ɚ/g, 'ə').replace(/ɹ(?![ˈˌ]?[aeiouæɑɒɔəɛɪʊʌiu])/g, '').replace(/ɾ/g, 't');
function listed(w, lang) {
  const k = w.toLowerCase(); let e = SAY[k], tail = ''; if (!e && /'s$/.test(k)) { e = SAY[k.slice(0, -2)]; tail = "'s"; } if (!e && /[^s]s$/.test(k) && SAY[k.slice(0, -1)] && k.length > 5) { e = SAY[k.slice(0, -1)]; tail = 's'; }
  if (!e) return null; let [us, gb] = e.split('|'); let p = lang === 'b' ? gb || toGB(us) : us; if (tail) p += HISS.test(p) ? 'ɪz' : UNVOICED.test(p) ? 's' : 'z'; return p;
}
const PRO = /^(i|he|she|it|we|you|they|who|that|there|what|how|where|thou|ye|one|god|heaven|this)$/i;
// Old spellings such as "wak'd" and "wand'ring" are written out before they are pronounced.
const old = w => { let m; if ((m = w.match(/^([A-Za-z-]{2,})'d$/)) && !PRO.test(m[1])) return m[1].replace(/i$/, 'y').replace(/([^aeiou])y$/i, '$1i') + (/e$/.test(m[1]) ? 'd' : 'ed'); if ((m = w.match(/^([A-Za-z]{2,}[^aeiou])'(ring|red|rous|ry|ning|ling)$/))) return m[1] + ({ ring: 'ering', red: 'ered', rous: 'erous', ry: 'ery', ning: 'ening', ling: 'eling' })[m[2]]; if ((m = w.match(/^([a-z]{3,}in)'$/))) return m[1]; return w; };
// A small word at the edge of a piece that was sent alone would be stressed, as in "Duke OF Syracuse". These are not.
const SMALL = 'ðə|ðɪ|ænd|and|ʌv|ɒv|tə|tuː|ɪn|æt|at|maɪ|ðaɪ|baɪ|ɪz|æz|az|wɪð|fɔːɹ|fɔː|fɹʌm|fɹɒm|hɪz|hɜː|jʊɹ|jɔː|ɐ|ɐn|də|lə|ðæt|ðat|bʌt|bɐt|ɔːɹ|ɔː', S1 = new RegExp(`(^| )ˈ(${SMALL})$`), S2 = new RegExp(`^ˈ(${SMALL})(?= )`); const light = (p, before, after) => { if (after) p = p.replace(/^ˈeɪ$/, 'ɐ').replace(S1, '$1$2'); return before ? p.replace(S2, '$1') : p; };
const PUNC = /([;:,.!?"()]+)/;
// ph(text, language) comes from the pronouncing program: 'en-us' or 'en' (British).
export async function phonemes(text, lang, ph) {
  let named = 0; const T = wordsOf(text), out = [], L = lang === 'b' ? 'en' : 'en-us', put = async (q, l, after) => { if (q.length) { const s = q.join(' ').trim(); if (/[A-Za-z\u00c0-\u024f]/.test(s)) out.push(light(fix((await ph(s, l)).join(' ').trim(), lang), named, after)); named = 0; q.length = 0; } };
  for (const part of T.split(PUNC)) {
    if (!part.trim()) continue; if (PUNC.test(part) && !/[A-Za-z]/.test(part)) { const p = part.replace(/\.{2,}/g, '\u2026').replace(/[()]/g, ',').replace(/"+/g, '').replace(/([,;:.])[,;:.]+/g, '$1').replace(/!{2,}/g, '!').replace(/\?{2,}/g, '?'); if (p) out.push('\u0001' + p); continue; }
    if (FRENCH.test(part)) { for (const w of part.trim().split(/\s+/)) if (FR[w.toLowerCase()]) out.push(FR[w.toLowerCase()]); else await put([w], L); continue; }
    named = 0; const q = []; for (const w0 of part.trim().split(/\s+/)) { let w = w0, p = null; const m = w.match(/^\u0002(.+)\u0002$/); if (m) p = m[1]; else { p = listed(w, lang) || listed(w.replace(/'$/, ''), lang); if (!p) w = old(w); if (!p && w !== w0) p = listed(w, lang); } if (p) { await put(q, L, 1); out.push(p); named = 1; } else q.push(w); } await put(q, L);
  }
  let s = ''; for (const o of out) s += o[0] === '\u0001' ? o.slice(1) : (s ? ' ' : '') + o; s = s.replace(/\u0002/g, '').trim(); if (!/[.!?\u2026,;:]$/.test(s)) s += '.'; return s;
}
// The same corrections that the makers of the model use for this pronouncing program.
const fix = (p, lang) => { p = p.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').replace(/ z(?=[;:,.!?\u2026 ]|$)/g, 'z').replace(/\u200d|\u0361/g, '').replace(/ɐ̃/g, 'ɐ\u0303'); return lang === 'a' ? p.replace(/(?<=nˈaɪn)ti(?!ː)/g, 'di') : p; };
export const tokens = p => { const o = [0]; for (const c of p) { const k = VOCAB[c]; if (k !== undefined) o.push(k); } if (o.length > 509) o.length = 509; o.push(0); return o; };
// A long line is spoken in several breaths. Each piece ends at a sentence, or at a comma when a sentence is very long.
export function breaths(text, max = 320) {
  const t = plain(text); if (t.length <= max) return [t]; const out = []; let cur = ''; for (const w of t.match(/[^.!?;:]+[.!?;:]*["']?\s*|[.!?;:]+/g) || [t]) { let r = w; if ((cur + r).length > max && cur) { out.push(cur.trim()); cur = ''; } while (r.length > max) { let i = r.lastIndexOf(', ', max) + 1; if (i < 60) i = r.lastIndexOf(' ', max); if (i < 1) i = max; out.push(r.slice(0, i).trim()); r = r.slice(i); } cur += r; } if (cur.trim()) out.push(cur.trim()); return out.filter(speakable);
}
// One row of the voice, mixed from the model's own voices. rows: name -> Float32Array of 510 x 256.
export function styleRow(mix, rows, n) { const o = new Float32Array(256), at = lim(n - 2, 0, 509) * 256; let sum = 0; for (const k in mix) sum += mix[k]; for (const k in mix) { const w = mix[k] / sum, R = rows[k]; for (let i = 0; i < 256; i++) o[i] += w * R[at + i]; } return o; }
// ---- Finishing: cut the silence at both ends, set the same loudness for everybody, and soften the edges.
export function trim(x, pad = .05) { const N = 240, th = .006; let a = 0, b = x.length; const loud = i => { let s = 0; const e = Math.min(x.length, i + N); for (let j = i; j < e; j++) s += x[j] * x[j]; return Math.sqrt(s / Math.max(1, e - i)) > th; }; while (a < b && !loud(a)) a += N; while (b > a + N && !loud(b - N)) b -= N; const p = pad * RATE | 0; return x.subarray(Math.max(0, a - p), Math.min(x.length, b + p * 1.6 | 0)); }
export function level(x, target = .085) { const N = 480; const e = []; for (let i = 0; i + N <= x.length; i += N) { let s = 0; for (let j = i; j < i + N; j++) s += x[j] * x[j]; e.push(s / N); } if (!e.length) return x; const top = Math.max(...e), act = e.filter(v => v > top * .01), rms = Math.sqrt(act.reduce((p, c) => p + c, 0) / act.length) || 1; let g = target / rms, pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); g = Math.min(g, 12); const o = new Float32Array(x.length), k = pk * g; for (let i = 0; i < x.length; i++) { let v = x[i] * g; if (k > .9) { const a = Math.abs(v); if (a > .6) v = Math.sign(v) * (.6 + .36 * Math.tanh((a - .6) / .36)); } o[i] = v; } const f = Math.min(240, x.length >> 2); for (let i = 0; i < f; i++) { o[i] *= i / f; o[o.length - 1 - i] *= i / f; } return o; }
// Change the pitch by playing the samples faster; the speed asked from the model makes up for it.
export function resample(x, p) { if (Math.abs(p - 1) < .003) return x; const n = Math.floor(x.length / p), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i * p, k = t | 0, f = t - k, a = x[k - 1] || 0, b = x[k] || 0, c = x[k + 1] || 0, d = x[k + 2] || 0; o[i] = b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); } return o; }
// The model adds a stray sound to a line of one or two words. Such a line is spoken with a sentence after it, and the
// sound is cut in the pause between them. When no clear pause is found, the line is spoken alone and a little faster.
const AFTER = { a: ' \u2026 ænd ðˈɛn wiː wˈɔːkt hˈoʊm təɡˈɛðɚ.', b: ' \u2026 and ðˈɛn wiː wˈɔːkt hˈəʊm təɡˈɛðə.' };
export const isShort = p => p.length < 17 && !p.includes(',');
export function firstPart(x, sounds, r) { const N = 240, e = []; for (let j = 0; j + N <= x.length; j += N) { let q = 0; for (let z = j; z < j + N; z++) q += x[z] * x[z]; e.push(Math.sqrt(q / N)); } const top = Math.max(...e), a = e.findIndex(v => v > top * .15), lo = a + sounds * 6 / r, hi = Math.min(e.length - 60, a + (34 + sounds * 10) / r); let from = 0, len = 0, k = 0; for (let j = a + 8; j < hi + 25; j++) { k = e[j] < top * .05 ? k + 1 : 0; const f = j - k + 1; if (k > len && f >= lo && f <= hi) { len = k; from = f; } } return len < 5 ? null : x.subarray(0, (from + Math.min(5, len - 1)) * N); }
async function speakShort(p, d, run, rows) { const say = async (q, r) => { const ids = tokens(q); return run(ids, styleRow(d.mix, rows, ids.length), r / d.p); }; const x = firstPart(await say(p.replace(/([.!?])$/, '$1') + AFTER[d.lang], d.r), p.replace(/[^a-zɑ-ʒæðθŋɡ]/g, '').length, d.r / d.p); return x && x.length > RATE * .16 ? x : say(p, d.r * 1.1); }
// Speak one line. run(ids, style, speed) gives raw samples; ph is the pronouncing program; rows are the voices.
// Now and then the model makes a short "s" before a first word that has none ("s-I am late"). The sound up to the first voice is cut away.
const NOHISS = /^[ˈˌ]*(?!dʒ)[nmlɹwjaeiouɑæɐʌɔɒəɛɪʊɜbɡ]/;
export function clearStart(x, p) {
  if (!NOHISS.test(p)) return x; const N = 480, W = []; for (let i = 0; i + N <= x.length && W.length < 25; i += N) { let e = 0, h = 0; for (let j = i + 1; j < i + N; j++) { e += x[j] * x[j]; h += (x[j] - x[j - 1]) ** 2; } W.push([Math.sqrt(e / N), h / (e + 1e-12)]); }
  const top = Math.max(...W.map(w => w[0]), .001), voice = W.findIndex(w => w[0] > top * .25 && w[1] < .4); let n = 0, last = 0, most = 0; for (let k = 0; k < voice; k++) if (W[k][0] > top * .08 && W[k][1] > 1) { n++; last = k + 1; most = Math.max(most, W[k][0] / top); }
  if (n < 2 || n * most < .35) return x; const o = x.slice(last * N + 240); for (let i = 0; i < 120 && i < o.length; i++) o[i] *= i / 120; return o;
}
export async function speakLine({ text, d, run, ph, rows, max, raw: asMade }) {
  const out = []; for (const b of breaths(text, max)) { const p = await phonemes(b, d.lang, ph), ids = tokens(p), raw = isShort(p) ? await speakShort(p, d, run, rows) : await run(ids, styleRow(d.mix, rows, ids.length), d.r / d.p); out.push(resample(asMade ? trim(raw) : clearStart(trim(raw), p), d.p)); }
  const gap = RATE * .16 | 0, n = out.reduce((k, x) => k + x.length, 0) + gap * Math.max(0, out.length - 1), all = new Float32Array(n); let at = 0; for (const x of out) { all.set(x, at); at += x.length + gap; } return level(all);
}
