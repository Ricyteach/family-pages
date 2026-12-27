// The voice of every actor. This table can be extended: one line for each new actor.
//   mix    the model's own voices and how much of each (the shares need not add up to 1)
//   lang   'a' American, 'b' British
//   p      pitch: 1 is unchanged, .95 is a little lower, 1.1 is higher (adults .90 to 1.12, children 1.08 to 1.25)
//   r      speed: 1 is ordinary
//   child  1 for a child, whose voice is not raised again when a part is small
// An actor who is missing here still gets a voice, made from the actor's age and sex in speech.js (voiceOf).
// The model's voices are synthetic. None of these mixtures is meant to sound like any real person.
const V = (mix, lang, p, r, child) => ({ mix, lang, p, r, ...(child ? { child: 1 } : {}) });
export const VOICES = {
  narrator: V({ bf_emma: .85, af_heart: .15 }, 'b', .98, .92),
  beatrix: V({ bf_emma: .35, bf_isabella: .4, af_kore: .25 }, 'b', .9, .85), odessa: V({ af_heart: 1 }, 'a', 1.02, .97), marguerite: V({ af_bella: .4, af_nicole: .6 }, 'a', .97, 1.08), priya: V({ af_kore: .5, af_aoede: .5 }, 'a', .96, .9),
  ingrid: V({ af_sarah: 1 }, 'a', .93, .92), temperance: V({ af_nova: .9, af_bella: .1 }, 'a', .91, .89), lucia: V({ af_bella: .6, af_aoede: .4 }, 'a', 1.08, 1), hana: V({ af_jessica: .55, af_sky: .45 }, 'a', 1.12, .9),
  rosalind: V({ bf_isabella: .9, af_aoede: .1 }, 'b', .97, 1), adaeze: V({ af_alloy: .6, af_kore: .4 }, 'a', .93, .94), philippa: V({ bf_alice: .75, bf_lily: .25 }, 'b', 1.03, .99), eulalia: V({ bf_lily: .5, af_nicole: .5 }, 'b', 1.1, .95),
  barnaby: V({ bm_lewis: .75, am_onyx: .25 }, 'b', .92, .87), augustus: V({ am_fenrir: .7, am_onyx: .3 }, 'a', .95, .97), desmond: V({ am_onyx: .75, am_michael: .25 }, 'a', 1.02, .93), rafael: V({ am_puck: .85, am_michael: .15 }, 'a', 1.03, .97),
  tobias: V({ bm_fable: .85, am_liam: .15 }, 'b', 1.1, .91), silas: V({ bm_daniel: .85, bm_lewis: .15 }, 'b', .97, .84), kenji: V({ am_echo: .7, am_liam: .3 }, 'a', .95, .86), leopold: V({ bm_george: .75, bm_fable: .25 }, 'b', 1.1, 1.06),
  hamish: V({ am_santa: .45, bm_fable: .35, am_fenrir: .2 }, 'b', .87, .92), omar: V({ am_michael: .85, bm_george: .15 }, 'a', .95, .93), percival: V({ am_eric: .8, am_puck: .2 }, 'a', 1.1, .92), montgomery: V({ am_onyx: .6, bm_george: .4 }, 'a', .9, .87),
  // The players who joined on December 26
  clementine: V({ af_kore: .65, af_jessica: .35 }, 'a', 1.11, .97), yevgenia: V({ bf_lily: .85, af_jessica: .15 }, 'b', .86, .85), opaline: V({ af_aoede: .9, bf_alice: .1 }, 'a', 1.05, .92), ngaire: V({ bf_lily: .8, af_river: .2 }, 'b', .94, .9),
  orlaith: V({ bf_isabella: .6, bf_lily: .4 }, 'b', 1.09, .93), dorcas: V({ bf_lily: .85, af_kore: .15 }, 'b', 1.14, .87), zuleika: V({ af_sky: .8, af_nova: .2 }, 'a', .94, .95), consuelo: V({ af_river: .75, af_nova: .25 }, 'a', .86, .95),
  meilin: V({ af_alloy: .8, bf_alice: .2 }, 'a', 1.02, .92), hortensia: V({ bf_alice: .7, af_kore: .3 }, 'b', 1, .9), noor: V({ af_jessica: .85, af_bella: .15 }, 'a', .96, .9), gwenllian: V({ bf_emma: .7, bf_isabella: .3 }, 'b', 1.08, .96),
  ignatius: V({ bm_daniel: .9, am_liam: .1 }, 'b', 1.03, .9), kwabena: V({ am_santa: .7, am_fenrir: .3 }, 'a', 1.06, .98), bartholomew: V({ am_michael: .6, bm_lewis: .4 }, 'a', .91, .93), lorcan: V({ bm_george: .7, am_puck: .3 }, 'b', .97, .93),
  anselm: V({ bm_fable: .65, bm_george: .35 }, 'b', 1.04, .82), dmitri: V({ am_adam: .5, am_onyx: .5 }, 'a', .87, .9), solomon: V({ am_puck: .7, bm_fable: .3 }, 'a', .86, .87), hiroshi: V({ bm_lewis: .7, am_adam: .3 }, 'b', .98, .82),
  cuthbert: V({ bm_george: .5, am_puck: .5 }, 'b', 1.15, .96), joaquim: V({ am_liam: .8, am_eric: .2 }, 'a', .93, .97), wendell: V({ bm_george: .8, bm_lewis: .2 }, 'b', .92, .85), samir: V({ am_adam: .75, bm_lewis: .25 }, 'a', 1.12, 1),
  // The Young Players. Women's voices, or a little of a man's voice in them for the boys, made higher by the size of a child.
  lulu: V({ af_bella: .8, af_jessica: .2 }, 'a', 1.27, .93, 1), otis: V({ af_sky: .8, af_alloy: .2 }, 'a', 1.4, .85, 1), beatriz: V({ af_kore: .7, af_bella: .3 }, 'a', 1.3, .95, 1), ezra: V({ bf_emma: .6, bm_fable: .4 }, 'b', 1.28, .93, 1),
  nia: V({ af_heart: .6, af_kore: .4 }, 'a', 1.12, .92, 1), barney: V({ af_sarah: .8, am_fenrir: .2 }, 'a', 1.26, .97, 1), suki: V({ af_sky: .75, af_bella: .25 }, 'a', 1.26, .93, 1), caspian: V({ am_puck: .6, af_sky: .4 }, 'a', 1.17, .92, 1),
  tabitha: V({ bf_emma: .7, bf_alice: .3 }, 'b', 1.21, .93, 1), mateo: V({ af_aoede: .85, am_michael: .15 }, 'a', 1.25, .93, 1), willa: V({ bf_lily: .6, af_nicole: .4 }, 'b', 1.18, .93, 1), jasper: V({ af_jessica: .5, af_heart: .5 }, 'a', 1.27, .95, 1),
  honor: V({ bf_isabella: .8, af_heart: .2 }, 'b', 1.23, .92, 1), felix: V({ bm_fable: .6, bf_lily: .4 }, 'b', 1.18, .9, 1), tilly: V({ af_nicole: .5, af_heart: .5 }, 'a', 1.25, 1, 1), rufus: V({ am_eric: .6, af_nova: .4 }, 'a', 1.17, .92, 1),
  asha: V({ af_river: .85, af_heart: .15 }, 'a', 1.24, .93, 1), leo: V({ bf_isabella: .45, af_aoede: .55 }, 'b', 1.25, .92, 1), persis: V({ af_sarah: .5, bf_emma: .5 }, 'b', 1.08, .91, 1), dougal: V({ af_kore: .3, af_sky: .7 }, 'a', 1.37, .98, 1),
  thaddeus: V({ af_alloy: .55, af_nicole: .45 }, 'a', 1.32, .93, 1), wilf: V({ af_aoede: .75, am_puck: .25 }, 'a', 1.3, .85, 1)
};
