/* The rules of the five rounds. G (the game) is created in game.js. */
var R_KID = 26;
function dist(a, b) { var x = a.x - b.x, y = a.y - b.y; return Math.sqrt(x * x + y * y); }
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function nearest(p, list, ok) { var best = null, bd = 1e9; list.forEach(function (q) { if (q === p || (ok && !ok(q))) return; var d = dist(p, q); if (d < bd) { bd = d; best = q; } }); return best; }
function freeSpot(m) { for (var i = 0; i < 40; i++) { var s = { x: rand(F.x + m, F.x + F.w - m), y: rand(F.y + m, F.y + F.h - m) }; if (!G.obstacles.some(function (o) { return dist(o, s) < o.r + m; })) return s; } return { x: 640, y: 392 }; }
function up(p) { return !p.out && p.stun <= 0; }
function knock(b, dx, dy, force, stun) { var d = Math.sqrt(dx * dx + dy * dy) || 1; b.vx = dx / d * force; b.vy = dy / d * force; if (b.safe <= 0) { b.stun = b.little ? stun * .5 : stun; b.safe = b.stun + .7; b.st.eaten++; buzz(b, 90); return true; } return false; }
function lunge(p) { if (p.cd > 0) return; p.cd = p.little ? .8 : 1.1; p.dash = .24; p.vx = Math.cos(p.dir) * 640; p.vy = Math.sin(p.dir) * 640; sfx("dash"); puff(p.x, p.y + 18, 5); }
function pop(p, text, col) { G.fx.push({ k: "text", x: p.x, y: p.y - 58, t: .9, m: .9, s: text, c: col || COLORS[p.color][0] }); }
function puff(x, y, n) { for (var i = 0; i < n; i++) G.fx.push({ k: "puff", x: x, y: y, vx: rand(-110, 110), vy: rand(-110, 60), t: .45, m: .45, r: rand(4, 9) }); }
var YARD = [{ kind: "tree", x: 330, y: 250, r: 26 }, { kind: "tree", x: 950, y: 250, r: 26 }, { kind: "snowman", x: 640, y: 400, r: 32 }, { kind: "tree", x: 330, y: 560, r: 26 }, { kind: "tree", x: 950, y: 560, r: 26 }];

var ROUNDS = [
  { id: "mittens", name: "Lost Mittens", verb: "BUMP", unit: "mittens", yard: YARD,
    how: "Pick up every mitten you can. Bump another player and some of theirs will fall out. Gold mittens count for three.",
    init: function () { this.items = []; for (var i = 0; i < 14; i++) this.add(); this.gold = 6; },
    add: function (x, y, v) { var s = x == null ? freeSpot(34) : { x: clamp(x, F.x + 25, F.x + F.w - 25), y: clamp(y, F.y + 25, F.y + F.h - 25) }; this.items.push({ x: s.x, y: s.y, v: v || 1, c: (Math.random() * 8) | 0, wait: x == null ? 0 : .45 }); },
    step: function (dt) {
      this.gold -= dt; if (this.gold < 0) { this.gold = 7; this.add(null, null, 3); }
      if (this.items.length < 10 + G.players.length) this.add();
      this.items = this.items.filter(function (it) { it.wait -= dt; if (it.wait > 0) return true;
        for (var i = 0; i < G.players.length; i++) { var p = G.players[i]; if (up(p) && dist(p, it) < 42) { p.rs += it.v; p.st.mittens += it.v; sfx(it.v > 1 ? "gold" : "pick"); if (it.v > 1) pop(p, "+3"); return false; } } return true; });
    },
    act: lunge,
    hit: function (a, b) { var n = Math.min(3, b.rs); if (knock(b, b.x - a.x, b.y - a.y, 480, .7)) { b.rs -= n; for (var i = 0; i < n; i++) this.add(b.x + rand(-85, 85), b.y + rand(-85, 85)); a.st.shoves++; } },
    under: function (g) { this.items.forEach(function (it) { if (it.wait > 0 && (it.wait * 20 | 0) % 2) return; if (it.v > 1) circle(g, it.x, it.y, 26, "rgba(240,180,41,.35)"); drawMitten(g, it.x, it.y, it.v > 1 ? "#f0b429" : COLORS[it.c][0], it.v > 1 ? 1.45 : 1.1); }); },
    ai: function (p) { var foe = nearest(p, G.players, function (q) { return up(q) && q.rs > 4 && q.safe <= 0; }); if (foe && dist(p, foe) < 95) return { x: foe.x, y: foe.y, a: Math.random() < .5 }; return nearest(p, this.items) || foe; } },

  { id: "snowballs", name: "Snowball Fight", verb: "THROW", unit: "hits", yard: YARD.concat([{ kind: "snowman", x: 140, y: 400, r: 32 }, { kind: "snowman", x: 1140, y: 400, r: 32 }]),
    how: "Point toward somebody and throw. Every hit is a point. Trees and snowmen stop snowballs, so hide behind them.",
    init: function () { this.balls = []; },
    act: function (p) {
      if (p.cd > 0) return; p.cd = p.little ? .4 : .55; var best = null, bs = p.little ? 9 : .62;
      G.players.forEach(function (q) { if (q === p || q.out || q.safe > 0) return; var d = dist(p, q); if (d > 560) return; var da = Math.abs(Math.atan2(Math.sin(Math.atan2(q.y - p.y, q.x - p.x) - p.dir), Math.cos(Math.atan2(q.y - p.y, q.x - p.x) - p.dir))); var s = p.little ? d / 100 : da; if (s < bs) { bs = s; best = q; } });
      var a = p.dir; if (best) { var tt = dist(p, best) / 640; a = Math.atan2(best.y + best.vy * tt * .6 - p.y, best.x + best.vx * tt * .6 - p.x); }
      if (p.bot) a += rand(-.17, .17);
      this.balls.push({ x: p.x + Math.cos(a) * 26, y: p.y + Math.sin(a) * 26, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, t: .95, by: p }); p.dir = a; p.st.thrown++; sfx("throw");
    },
    step: function (dt) {
      this.balls = this.balls.filter(function (b) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; var i;
        if (b.t < 0 || b.x < F.x || b.x > F.x + F.w || b.y < F.y || b.y > F.y + F.h) { puff(b.x, b.y, 4); return false; }
        for (i = 0; i < G.obstacles.length; i++) if (dist(b, G.obstacles[i]) < G.obstacles[i].r + 6) { puff(b.x, b.y, 7); sfx("thud"); return false; }
        for (i = 0; i < G.players.length; i++) { var p = G.players[i]; if (p !== b.by && !p.out && dist(b, p) < 36) { puff(b.x, b.y, 11); if (knock(p, b.vx, b.vy, 300, .8)) { b.by.rs++; b.by.st.hits++; pop(b.by, "+1"); sfx("splat"); } return false; } }
        return true; });
    },
    hit: null,
    over: function (g) { this.balls.forEach(function (b) { oval(g, b.x, b.y + 18, 9, 4, "rgba(30,60,90,.25)"); circle(g, b.x, b.y - 6, 11, "#a9c4da"); circle(g, b.x - 2, b.y - 8, 9, "#fff"); }); },
    ai: function (p) { var f = nearest(p, G.players, function (q) { return up(q) && q.safe <= 0; }); if (!f) return null; var d = dist(p, f), side = p.color % 2 ? 1 : -1; if (d < 330) return { x: p.x + (f.y - p.y) * side + (d < 170 ? p.x - f.x : 0), y: p.y - (f.x - p.x) * side + (d < 170 ? p.y - f.y : 0), a: Math.random() < .5, face: f }; return f; } },

  { id: "plow", name: "Shovel the Yard", verb: "BUMP", unit: "squares", yard: [], T: 40, C: 30, Rw: 15,
    how: "Clear snow by walking through it. Your squares turn your color. Walk over other people's squares to take them. Grab a big shovel for a wider path.",
    init: function () { this.own = []; for (var i = 0; i < this.C * this.Rw; i++) this.own.push(null); this.cv = newCanvas(F.w, F.h); this.g = this.cv.getContext("2d"); this.shovel = null; this.wait = 7; },
    act: lunge,
    hit: function (a, b) { if (knock(b, b.x - a.x, b.y - a.y, 480, .7)) a.st.shoves++; },
    step: function (dt) {
      var me = this; this.wait -= dt; if (!this.shovel && this.wait < 0) this.shovel = freeSpot(60);
      G.players.forEach(function (p) {
        if (p.big > 0) p.big -= dt; if (!up(p)) return;
        if (me.shovel && dist(p, me.shovel) < 46) { p.big = 6; me.shovel = null; me.wait = 6; sfx("gold"); pop(p, "BIG SHOVEL"); }
        var r = p.big > 0 ? 78 : 34, T = me.T, x0 = Math.floor((p.x - F.x - r) / T), x1 = Math.floor((p.x - F.x + r) / T), y0 = Math.floor((p.y - F.y - r) / T), y1 = Math.floor((p.y - F.y + r) / T);
        for (var cy = Math.max(0, y0); cy <= Math.min(me.Rw - 1, y1); cy++) for (var cx = Math.max(0, x0); cx <= Math.min(me.C - 1, x1); cx++) {
          var dx = cx * T + T / 2 - (p.x - F.x), dy = cy * T + T / 2 - (p.y - F.y), i = cy * me.C + cx; if (dx * dx + dy * dy > r * r || me.own[i] === p) continue;
          if (me.own[i]) me.own[i].rs--; me.own[i] = p; p.rs++; p.st.tiles++;
          me.g.fillStyle = DARK[p.color]; me.g.fillRect(cx * T, cy * T, T, T); me.g.fillStyle = LIGHT[p.color]; me.g.fillRect(cx * T + 2, cy * T + 2, T - 4, T - 4); me.g.fillStyle = COLORS[p.color][0]; me.g.fillRect(cx * T + 2, cy * T + 9, T - 4, 9); me.g.fillRect(cx * T + 2, cy * T + 26, T - 4, 9);
        } });
    },
    under: function (g) { g.globalAlpha = .8; g.drawImage(this.cv, F.x, F.y); g.globalAlpha = 1; if (this.shovel) { var s = this.shovel; circle(g, s.x, s.y, 34, "rgba(240,180,41,.55)"); g.save(); g.translate(s.x, s.y); g.rotate(.6); g.fillStyle = "#8a5a35"; g.fillRect(-4, -30, 8, 38); g.fillStyle = "#26312c"; g.fillRect(-11, -34, 22, 7); g.fillStyle = "#c22a22"; g.fillRect(-17, 5, 34, 24); g.restore(); } },
    ai: function (p) { if (this.shovel && dist(p, this.shovel) < 380) return this.shovel; if (p.goal && dist(p, p.goal) > 40 && this.own[p.goal.i] !== p) return p.goal; var best = null, bs = 1e9; for (var k = 0; k < 26; k++) { var i = (Math.random() * this.own.length) | 0; if (this.own[i] === p) continue; var q = { i: i, x: F.x + (i % this.C + .5) * this.T, y: F.y + (Math.floor(i / this.C) + .5) * this.T }, d = dist(p, q) + (this.own[i] ? 0 : 60); if (d < bs) { bs = d; best = q; } } return p.goal = best; } },

  { id: "ice", name: "Thin Ice", verb: "SHOVE", unit: "points", yard: [], water: true, slip: true,
    how: "Shove other players into the pond for two points. You earn a point for staying dry and lose one for falling in. The ice keeps shrinking.",
    init: function () { this.k = 1; this.dry = 0; },
    rx: function () { return 540 * this.k; }, ry: function () { return 268 * this.k; },
    act: lunge,
    hit: function (a, b) { b.last = a; b.lastT = 3; a.vx *= .3; a.vy *= .3; if (knock(b, b.x - a.x, b.y - a.y, 660, .5)) { a.st.shoves++; sfx("thud"); } },
    step: function (dt) {
      var me = this; this.k = 1 - .48 * clamp(1 - G.time / G.dur, 0, 1); this.dry += dt; var pay = this.dry > 8; if (pay) this.dry = 0;
      G.players.forEach(function (p) {
        if (p.lastT > 0) p.lastT -= dt;
        if (p.out) { p.out -= dt; if (p.out <= 0) { p.out = 0; p.x = 640 + rand(-90, 90); p.y = 392 + rand(-50, 50); p.vx = p.vy = 0; p.safe = 1.6; p.stun = 0; } return; }
        if (pay && G.time > 1) p.rs++;
        var dx = (p.x - 640) / me.rx(), dy = (p.y + 14 - 392) / me.ry();
        if (dx * dx + dy * dy > 1) { p.out = p.little ? 1.2 : 2; p.st.falls++; p.rs = Math.max(0, p.rs - 1); buzz(p, 200); sfx("splash"); for (var i = 0; i < 14; i++) G.fx.push({ k: "drop", x: p.x, y: p.y, vx: rand(-150, 150), vy: rand(-280, -80), t: .6, m: .6, r: rand(3, 7) }); if (p.lastT > 0 && p.last) { p.last.rs += 2; pop(p.last, "+2"); } }
      });
    },
    under: function (g, t) { var a = this.rx(), b = this.ry(); oval(g, 640, 408, a, b, "#8fb9d3"); oval(g, 640, 392, a, b, "#e6f3fb"); g.strokeStyle = "rgba(120,170,205,.55)"; g.lineWidth = 4; g.beginPath(); g.ellipse(640, 392, a * .93, b * .92, 0, 0, TAU); g.moveTo(640 - a * .5, 392 - b * .3); g.lineTo(640 - a * .2, 392 - b * .1); g.lineTo(640 - a * .26, 392 + b * .3); g.moveTo(640 + a * .3, 392 + b * .4); g.lineTo(640 + a * .42, 392 - b * .1); g.lineTo(640 + a * .6, 392 - b * .25); g.stroke();
      G.players.forEach(function (p) { if (p.out) { circle(g, p.x, p.y + Math.sin(t * 6) * 3, 12, COLORS[p.color][0]); circle(g, p.x, p.y - 13 + Math.sin(t * 6) * 3, 6, "#fff"); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y + 12, 22 + Math.sin(t * 5) * 4, 8, 0, 0, TAU); g.stroke(); } }); },
    ai: function (p) { var dx = (p.x - 640) / this.rx(), dy = (p.y - 392) / this.ry(); if (dx * dx + dy * dy > .5) return { x: 640, y: 392, hard: true }; var f = nearest(p, G.players, function (q) { return !q.out && q.safe <= 0; }); if (!f) return { x: 640, y: 392 }; return { x: f.x, y: f.y, a: dist(p, f) < 105 && Math.random() < .35 }; } },

  { id: "cookie", name: "The Last Cookie", verb: "BUMP", unit: "seconds", yard: YARD,
    how: "There is only one cookie. Hold it for as long as you can. Bump whoever has it and it becomes yours.",
    init: function () { this.c = { x: 640, y: 250, by: null, safe: 0 }; },
    act: lunge,
    take: function (p) { this.c.by = p; this.c.safe = 1; p.st.cookie++; p.safe = Math.max(p.safe, .9); sfx("gold"); pop(p, "MINE!"); buzz(p, 60); },
    hit: function (a, b) { var c = this.c; if (c.by === b && c.safe <= 0) { b.safe = 0; knock(b, b.x - a.x, b.y - a.y, 460, .6); a.st.shoves++; this.take(a); } else if (c.by !== b && knock(b, b.x - a.x, b.y - a.y, 460, .6)) a.st.shoves++; },
    step: function (dt) {
      var c = this.c, me = this; c.safe -= dt;
      if (!c.by) G.players.forEach(function (p) { if (!c.by && up(p) && dist(p, c) < 46) me.take(p); });
      else { c.by.held = (c.by.held || 0) + dt; c.by.rs = Math.floor(c.by.held); if (c.safe <= 0) G.players.forEach(function (p) { if (p.little && p !== c.by && up(p) && c.safe <= 0 && dist(p, c.by) < 58) me.hit(p, c.by); }); }
    },
    speed: function (p) { return this.c.by === p ? .86 : 1; },
    under: function (g, t) { if (!this.c.by) drawCookie(g, this.c.x, this.c.y, 1.4 + Math.sin(t * 5) * .1); else { g.strokeStyle = "#f0b429"; g.lineWidth = 6; g.beginPath(); g.ellipse(this.c.by.x, this.c.by.y + 20, 42, 18, 0, 0, TAU); g.stroke(); } },
    over: function (g, t) { var b = this.c.by; if (b) drawCookie(g, b.x, b.y - 92 + Math.sin(t * 7) * 3, 1.1); },
    ai: function (p) { var c = this.c; if (!c.by) return c; if (c.by !== p) return { x: c.by.x, y: c.by.y, a: dist(p, c.by) < 115 && Math.random() < .3 }; var f = nearest(p, G.players), k = 170 / Math.max(60, dist(p, f)); return { x: p.x + (p.x - f.x) * k + (640 - p.x) * .45, y: p.y + (p.y - f.y) * k + (392 - p.y) * .55 }; } }
];
