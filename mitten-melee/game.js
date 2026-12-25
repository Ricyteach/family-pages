/* The Great Mitten Melee: the big-screen program. Phones connect through play/index.html. */
(function () {
  function $(s) { return document.querySelector(s); }
  var Q = location.search, IS_CAST = /CrKey/.test(navigator.userAgent), FAST = /[?&]fast/.test(Q);
  var world = $("#world"), g = world.getContext("2d"), yard = newCanvas(W, H), stage = $("#stage");
  var G = window.G = { players: [], obstacles: [], fx: [], phase: "choose", round: -1, time: 0, dur: 45, t: 0, bots: true };
  var MAX = 8, BOTS = ["Gravy", "Figgy", "Tinsel", "Nutmeg", "Truffle", "Sprout", "Pudding", "Crumpet"], PADS = ["Biscuit", "Waffles", "Pickle", "Noodle", "Turnip", "Muffin", "Radish", "Dumpling"];
  var timer = 0, shown = "", snow = [], slow = 0, flakes = 46;

  /* ---------- fit the 1280 by 720 picture to any screen ---------- */
  function fit() { var k = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = "scale(" + k + ") translate(-50%,-50%)"; }
  addEventListener("resize", fit); fit(); drawKnit($("#knit"));
  for (var i = 0; i < flakes; i++) snow.push({ x: rand(0, W), y: rand(0, H), v: rand(28, 75), r: rand(1.6, 4) });

  /* ---------- sound ---------- */
  var ac = null, muted = false, tuneAt = 0, tuneI = 0;
  /* "Jingle Bells," James Pierpont, 1857: [note, beats] */
  var TUNE = [[64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, .5], [64, 4], [65, 1], [65, 1], [65, 1.5], [65, .5], [65, 1], [64, 1], [64, 1], [64, .5], [64, .5], [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
    [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, .5], [64, 4], [65, 1], [65, 1], [65, 1.5], [65, .5], [65, 1], [64, 1], [64, 1], [64, .5], [64, .5], [67, 1], [67, 1], [65, 1], [62, 1], [60, 4]];
  function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) {} }
  function tone(f, f2, d, type, v, at) { if (!ac || muted) return; var o = ac.createOscillator(), a = ac.createGain(), s = at || ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), s + d); a.gain.setValueAtTime(v, s); a.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(a); a.connect(ac.destination); o.start(s); o.stop(s + d + .02); }
  var SFX = { pick: [620, 930, .09, "triangle", .12], gold: [700, 1500, .28, "triangle", .16], dash: [240, 520, .13, "sine", .1], "throw": [520, 260, .1, "sine", .09], splat: [190, 60, .16, "square", .09], thud: [130, 60, .11, "triangle", .15], splash: [700, 90, .38, "sawtooth", .07], join: [520, 1040, .2, "triangle", .15], tick: [660, 660, .1, "square", .07], go: [880, 1320, .4, "square", .09], win: [523, 1046, .6, "triangle", .16] };
  window.sfx = function (n) { var s = SFX[n]; if (s) tone.apply(null, s); };
  function music() { if (!ac || muted || G.phase !== "play") { tuneAt = 0; return; } if (!tuneAt) tuneAt = ac.currentTime + .1; var beat = G.time < 12 ? .2 : .25; while (tuneAt < ac.currentTime + .25) { var n = TUNE[tuneI++ % TUNE.length], f = 440 * Math.pow(2, (n[0] - 57) / 12); tone(f, f, Math.min(.5, n[1] * beat * .9), "triangle", .045, tuneAt); tone(f / 4, f / 4, .12, "triangle", .06, tuneAt); tuneAt += n[1] * beat; } }

  /* ---------- players ---------- */
  function clean(s) { return String(s || "").replace(/[^\p{L}\p{N} .'!?-]/gu, "").trim().slice(0, 10); }
  function freeColor(want) { var used = G.players.map(function (p) { return p.color; }); if (want >= 0 && want < 8 && used.indexOf(want) < 0) return want; for (var i = 0; i < 8; i++) if (used.indexOf(i) < 0) return i; return 0; }
  function addPlayer(o) {
    if (G.players.length >= MAX) { var b = G.players.filter(function (p) { return p.bot; }).pop(); if (!b) return null; G.players.splice(G.players.indexOf(b), 1); }
    var p = { id: o.id, name: o.name, bot: !!o.bot, kind: o.kind || "phone", little: !!o.little, color: freeColor(o.color), link: o.link || null, input: { x: 0, y: 0, a: 0 }, total: 0, seen: performance.now(), st: { hits: 0, thrown: 0, eaten: 0, falls: 0, shoves: 0, dist: 0, mittens: 0, cookie: 0, tiles: 0 } };
    G.players.push(p); reset(p); if (!p.bot) sfx("join"); slots(); return p;
  }
  function reset(p) { p.x = 640; p.y = 392; p.vx = p.vy = p.speed = p.stun = p.safe = p.cd = p.dash = p.out = p.rs = p.big = p.lastT = p.held = p.think = 0; p.dir = Math.PI / 2; p.last = p.goal = p.want = null; }
  function removePlayer(p) { var i = G.players.indexOf(p); if (i >= 0) G.players.splice(i, 1); slots(); }
  function humans() { return G.players.filter(function (p) { return !p.bot; }); }
  function send(p, m) { if (p.link) try { p.link.send(m); } catch (e) {} }
  window.buzz = function (p, ms) { send(p, { t: "buzz", ms: ms }); };
  function tell(p) { var r = ROUNDS[G.round]; send(p, { t: "state", phase: G.phase, name: p.name, color: p.color, title: r ? r.name : "", verb: r ? r.verb : "", place: p.place || 0, pts: p.pts || 0, total: p.total, players: humans().length, bots: G.bots }); }
  function tellAll() { G.players.forEach(tell); }

  /* A message from any phone, over either kind of connection. */
  function onMessage(link, m) {
    if (typeof m === "string") { try { m = JSON.parse(m); } catch (e) { return; } }
    if (!m || typeof m !== "object") return;
    var p = link.player;
    if (m.t === "join") {
      var id = "ph:" + String(m.id).slice(0, 40), name = clean(m.name) || "Player";
      p = G.players.filter(function (q) { return q.id === id; })[0];
      if (p) { p.link = link; p.name = name; p.little = !!m.little; } else p = addPlayer({ id: id, name: name, little: m.little, link: link });
      if (!p) { link.send({ t: "full" }); return; }
      p.away = false; p.seq = -1; p.seen = performance.now(); link.player = p; slots(); tell(p); return;
    }
    if (!p || p.link !== link) return; p.seen = performance.now(); p.away = false;
    if (m.t === "in") { if (m.n <= p.seq) return; p.seq = m.n; var x = +m.x || 0, y = +m.y || 0, d = Math.sqrt(x * x + y * y); if (d > 1) { x /= d; y /= d; } if (m.a && !p.input.a && G.phase === "lobby") { var li = $("#slots").children[G.players.indexOf(p)]; if (li) { li.classList.remove("hop"); void li.offsetWidth; li.classList.add("hop"); sfx("pick"); } } p.input = { x: x, y: y, a: m.a ? 1 : 0 }; }
    else if (m.t === "start") pressStart();
    else if (m.t === "bots") { G.bots = !!m.on; tellAll(); hint(); }
    else if (m.t === "color" && (G.phase === "lobby" || G.phase === "final")) { for (var k = 1; k < 8; k++) { var c = (p.color + k) % 8; if (!G.players.some(function (q) { return q.color === c; })) { p.color = c; break; } } slots(); tell(p); }
    else if (m.t === "leave") { p.link = null; p.away = true; if (G.phase === "lobby") removePlayer(p); }
  }

  /* ---------- phones over the home network (PeerJS) ---------- */
  var code = "", peer = null;
  function newCode() { var a = "BCDFGHJKLMNPQRSTVWXZ", s = ""; for (var i = 0; i < 4; i++) s += a[(Math.random() * a.length) | 0]; return s; }
  function net(txt) { $("#netmsg").textContent = txt; }
  function openRoom() {
    var saved = ""; try { saved = sessionStorage.mmCode || ""; } catch (e) {} code = code || saved || newCode();
    if (typeof Peer === "undefined") { net("The phone connection did not load."); return; }
    peer = new Peer(TV_LINK.roomPrefix + code, TV_LINK.peerOptions());
    var mine = peer;
    peer.on("open", function () { try { sessionStorage.mmCode = code; } catch (e) {} $("#code").textContent = code; net("Up to eight players"); drawQR(); });
    peer.on("connection", function (c) { var link = { send: function (m) { if (c.open) c.send(m); } }; c.on("data", function (m) { onMessage(link, m); }); c.on("close", function () { var p = link.player; if (p && p.link === link) { p.link = null; p.away = true; } }); });
    peer.on("disconnected", function () { if (peer === mine && !mine.destroyed) setTimeout(function () { if (!mine.destroyed) mine.reconnect(); }, 2000); });
    peer.on("error", function (e) { if (e.type === "unavailable-id") { mine.destroy(); code = newCode(); setTimeout(openRoom, 300); } else if (e.type === "network" || e.type === "server-error" || e.type === "socket-error" || e.type === "socket-closed") { net("No phone connection yet. Trying again…"); if (!$("#code").textContent.match(/[A-Z]/)) { mine.destroy(); setTimeout(openRoom, 4000); } } });
  }
  function drawQR() {
    var q = qrcode(0, "M"); q.addData(location.origin + location.pathname.replace(/mitten-melee\/.*$/, "") + "play/?c=" + code + (/[?&]local=\d+/.exec(Q) || [""])[0].replace("?", "&")); q.make();
    var n = q.getModuleCount(), c = $("#qr"), x = c.getContext("2d"); c.width = c.height = (n + 4) * 6; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#26312c"; for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + 2) * 6, (r + 2) * 6, 6, 6);
  }

  /* ---------- Chromecast: messages from the phone that started the game ---------- */
  function startCast() {
    var s = document.createElement("script"); s.src = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";
    s.onload = function () { var ctx = cast.framework.CastReceiverContext.getInstance(), NS = TV_LINK.castChannel, links = {}, o = new cast.framework.CastReceiverOptions();
      o.disableIdleTimeout = true; o.customNamespaces = {}; o.customNamespaces[NS] = cast.framework.system.MessageType.JSON;
      ctx.addCustomMessageListener(NS, function (e) { var id = e.senderId; if (!links[id]) links[id] = { send: function (m) { ctx.sendCustomMessage(NS, id, m); } }; onMessage(links[id], e.data); });
      ctx.addEventListener(cast.framework.system.EventType.SENDER_DISCONNECTED, function (e) { var l = links[e.senderId]; if (l && l.player && l.player.link === l) { l.player.link = null; l.player.away = true; } delete links[e.senderId]; });
      ctx.start(o); };
    document.head.appendChild(s);
  }

  /* ---------- keyboard and game controllers plugged into this device ---------- */
  var keys = {}, KEYSETS = [{ id: "kb1", name: "Arrows", l: "ArrowLeft", r: "ArrowRight", u: "ArrowUp", d: "ArrowDown", a: "Space" }, { id: "kb2", name: "Letters", l: "KeyA", r: "KeyD", u: "KeyW", d: "KeyS", a: "KeyF" }];
  addEventListener("keydown", function (e) {
    if (G.phase === "choose") return; audio(); keys[e.code] = 1;
    if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return;
    if (e.code === "KeyM") muted = !muted; if (e.code === "KeyB") { G.bots = !G.bots; tellAll(); hint(); }
    if (e.code === "Enter") pressStart();
    KEYSETS.forEach(function (k) { if (e.code === k.a && !find(k.id)) addPlayer({ id: k.id, name: k.name, kind: "keyboard" }); });
  });
  addEventListener("keyup", function (e) { keys[e.code] = 0; }); addEventListener("blur", function () { keys = {}; });
  function find(id) { for (var i = 0; i < G.players.length; i++) if (G.players[i].id === id) return G.players[i]; return null; }
  function localInput() {
    KEYSETS.forEach(function (k) { var p = find(k.id); if (p) { var x = (keys[k.r] || 0) - (keys[k.l] || 0), y = (keys[k.d] || 0) - (keys[k.u] || 0), d = x && y ? .7071 : 1; p.input = { x: x * d, y: y * d, a: keys[k.a] || 0 }; } });
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) { var gp = pads[i], p = find("pad" + i); if (!gp || !gp.connected) { if (p) p.away = true; continue; }
      var m = readPad(gp); if (!p && m.a) { p = addPlayer({ id: "pad" + i, name: PADS[i % 8], kind: "controller" }); if (p) p.lock = 1; }
      if (!p) continue; p.away = false; p.input = m; if (!m.a) p.lock = 0;
      if (G.phase === "lobby" || G.phase === "final") { if (m.a && !p.lock) { p.hold = (p.hold || 0) + 1 / 60; if (p.hold > 1.2) { p.hold = 0; p.lock = 1; pressStart(); } } else p.hold = 0; } }
  }
  /* Any button is the action button, so unusual and very old controllers need no setup. */
  function readPad(gp) {
    var x = gp.axes[0] || 0, y = gp.axes[1] || 0, a = 0, std = gp.mapping === "standard", b = gp.buttons, i; if (Math.abs(x) < .28) x = 0; if (Math.abs(y) < .28) y = 0;
    for (i = 0; i < b.length; i++) if (b[i].pressed && !(std && i > 11 && i < 16)) a = 1;
    if (std && b.length > 15) { if (b[14].pressed) x = -1; if (b[15].pressed) x = 1; if (b[12].pressed) y = -1; if (b[13].pressed) y = 1; }
    else if (gp.axes.length > 9 && Math.abs(gp.axes[9]) <= 1.01 && gp.axes[9] !== 0) { var h = Math.round((gp.axes[9] + 1) * 3.5) * Math.PI / 4; x = Math.sin(h); y = -Math.cos(h); }
    var d = Math.sqrt(x * x + y * y); if (d > 1) { x /= d; y /= d; } return { x: x, y: y, a: a };
  }

  /* ---------- the order of the game ---------- */
  function phase(n, secs) { G.phase = n; timer = FAST ? Math.min(secs, 1.2) : secs; ["lobby", "intro", "scores", "final", "choose"].forEach(function (k) { $("#" + k).classList.toggle("on", k === n); }); $("#knit").style.display = n === "lobby" || n === "final" || n === "scores" ? "block" : "none"; document.body.classList.toggle("asking", n === "choose"); tellAll(); }
  function lobby() { G.players = G.players.filter(function (p) { return !p.bot; }); G.round = -1; phase("lobby", 0); slots(); hint(); }
  function pressStart() {
    if (G.phase !== "lobby" && G.phase !== "final") return; if (!humans().length) return;
    G.players = G.players.filter(function (p) { return !p.bot && !(p.away && p.kind === "phone"); });
    G.players.forEach(function (p) { p.total = 0; p.place = p.pts = 0; for (var k in p.st) p.st[k] = 0; });
    var want = G.bots ? 4 : 2, names = BOTS.slice().sort(function () { return Math.random() - .5; });
    while (G.players.length < want) addPlayer({ id: "bot" + G.players.length, name: names.pop(), bot: true, kind: "computer" });
    G.round = -1; nextRound();
  }
  function nextRound() {
    G.round++; if (G.round >= ROUNDS.length) return finish(); var r = ROUNDS[G.round];
    G.obstacles = r.yard; G.fx = []; G.dur = FAST ? 8 : 45; G.time = G.dur; paintYard(yard, G.obstacles, r.water);
    var n = G.players.length; G.players.forEach(function (p, i) { reset(p); var a = i / n * TAU - Math.PI / 2; p.x = 640 + Math.cos(a) * (r.slip ? 260 : 430); p.y = 392 + Math.sin(a) * (r.slip ? 130 : 215); }); r.init();
    var last = G.round === ROUNDS.length - 1; $("#intro .n").textContent = "Round " + (G.round + 1) + " of " + ROUNDS.length + (last ? ": double points" : ""); $("#intro h2").textContent = r.name; $("#intro p").textContent = r.how; $("#intro .btn").textContent = "Button: " + r.verb.charAt(0) + r.verb.slice(1).toLowerCase(); shown = "";
    phase("intro", 9);
  }
  function endRound() {
    var last = G.round === ROUNDS.length - 1, pts = [5, 3, 2, 1], s = G.players.slice().sort(function (a, b) { return b.rs - a.rs; }), place = 0;
    s.forEach(function (p, i) { if (i && s[i - 1].rs !== p.rs) place = i; p.place = place + 1; p.pts = (p.rs > 0 ? pts[Math.min(place, 3)] : 0) * (last ? 2 : 1); p.old = p.total; p.total += p.pts; });
    $("#scores h2").textContent = ROUNDS[G.round].name; var box = $("#lines"); box.textContent = ""; var top = Math.max.apply(null, s.map(function (p) { return p.total; }).concat([10]));
    s.sort(function (a, b) { return b.total - a.total; }).forEach(function (p) { var d = document.createElement("div"); d.className = "line"; var c = portrait(p, 60, 60, .72), n = document.createElement("b"), bar = document.createElement("div"), i = document.createElement("i"), r = document.createElement("span"), t = document.createElement("span"); n.textContent = p.name; bar.className = "bar"; i.style.background = COLORS[p.color][0]; i.style.width = p.old / top * 100 + "%"; bar.appendChild(i); r.className = "r"; r.textContent = p.rs + " " + ROUNDS[G.round].unit; r.style.width = "150px"; t.className = "p"; t.textContent = p.total; [c, n, bar, r, t].forEach(function (e) { d.appendChild(e); }); box.appendChild(d); setTimeout(function () { i.style.width = p.total / top * 100 + "%"; }, 350); });
    sfx("win"); phase("scores", 7);
  }
  function finish() {
    var s = G.players.slice().sort(function (a, b) { return b.total - a.total; }), top = s[0].total, win = s.filter(function (p) { return p.total === top; });
    $("#final h2").textContent = win.map(function (p) { return p.name; }).join(" and ") + (win.length > 1 ? " tie!" : " wins!");
    var A = [["eaten", "Most Snow Down the Collar"], ["falls", "Soggiest Socks"], ["cookie", "Stickiest Mittens"], ["hits", "Best Throwing Arm"], ["tiles", "Hardest Worker"], ["mittens", "Warmest Hands"], ["shoves", "Least Sorry"], ["dist", "Longest Walk"]], got = {}, extra = ["Nicest Hat", "Best Pom-Pom", "Rosiest Cheeks", "Most Polite", "Coziest Coat", "Bravest Boots", "Finest Mittens", "Best Sport"];
    A.forEach(function (a) { var b = null; G.players.forEach(function (p) { if (!got[p.id] && p.st[a[0]] > 0 && (!b || p.st[a[0]] > b.st[a[0]])) b = p; }); if (b) got[b.id] = a[1]; });
    var box = $("#awards"); box.textContent = ""; box.className = s.length < 5 ? "few" : ""; s.forEach(function (p, i) { p.place = 1 + s.filter(function (q) { return q.total > p.total; }).length; var d = document.createElement("div"), n = document.createElement("b"), a = document.createElement("span"), t = document.createTextNode(p.total + " points"); if (win.indexOf(p) >= 0) d.className = "win"; n.textContent = p.name; a.textContent = got[p.id] || extra[i]; d.appendChild(portrait(p, 120, 112, 1.35)); d.appendChild(n); d.appendChild(t); d.appendChild(a); box.appendChild(d); });
    phase("final", 0); hint(); sfx("win"); setTimeout(function () { sfx("go"); }, 500);
  }
  function portrait(p, w, h, k) { var c = newCanvas(w, h), x = c.getContext("2d"); x.scale(k, k); drawKid(x, { color: p.color, dir: Math.PI / 2, speed: 0, stun: 0 }, w / k / 2, h / k * .62, 0); return c; }
  function slots() { if (G.phase !== "lobby") return; var ul = $("#slots"); ul.textContent = ""; for (var i = 0; i < MAX; i++) { var li = document.createElement("li"), p = G.players[i]; if (p) { li.appendChild(portrait(p, 110, 108, 1.35)); var n = document.createElement("div"), s = document.createElement("small"); n.textContent = p.name; s.textContent = p.little ? "little player" : p.kind; li.appendChild(n); li.appendChild(s); } else { li.className = "empty"; li.textContent = "Open"; } ul.appendChild(li); } hint(); }
  function hint() { var n = humans().length, b = G.bots ? "Computer players fill empty places." : "Computer players are off."; $("#hint").textContent = (n ? "Start: phone button, Enter key, or hold a controller button. " : "Controller: press any button to join. Keyboard: press Space or F. ") + b; $("#hint2").textContent = "Press Start on any phone, Enter on the keyboard, or hold a controller button to play again."; }

  /* ---------- moving everything ---------- */
  function think(p, dt) { var r = ROUNDS[G.round]; p.think -= dt; if (p.think <= 0) { p.think = rand(.09, .2); p.want = r.ai(p); } var w = p.want; if (!w) { p.input = { x: 0, y: 0, a: 0 }; return; } var dx = w.x - p.x, dy = w.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    G.obstacles.forEach(function (o) { var ox = p.x - o.x, oy = p.y - o.y, od = Math.sqrt(ox * ox + oy * oy); if (od < o.r + 62) { dx += (ox / od - oy / od * 1.3) * d; dy += (oy / od + ox / od * 1.3) * d; } });
    d = Math.sqrt(dx * dx + dy * dy) || 1; var k = d < 12 ? 0 : w.hard ? 1 : .84; p.input = { x: dx / d * k, y: dy / d * k, a: w.a ? 1 : 0 }; if (w.face && w.a) p.aim = Math.atan2(w.face.y - p.y, w.face.x - p.x); else p.aim = null; }
  function step(dt) {
    var r = ROUNDS[G.round], ps = G.players, i, j; G.time -= dt;
    ps.forEach(function (p) {
      if (p.bot || p.away) think(p, dt); p.cd -= dt; p.safe -= dt; p.dash -= dt; if (p.stun > 0) p.stun -= dt; if (p.out) return;
      var n = p.input, free = p.stun <= 0, len = Math.sqrt(n.x * n.x + n.y * n.y), top = 285 * (p.little ? 1.06 : 1) * (r.speed ? r.speed(p) : 1);
      if (free && len > .15) p.dir = Math.atan2(n.y, n.x); if (free && p.aim != null && (p.bot || p.away)) p.dir = p.aim;
      var grip = p.dash > 0 || !free ? (r.slip ? 1 : 3) : r.slip ? 2.1 : 11, k = 1 - Math.exp(-grip * dt); p.vx += ((free ? n.x * top : 0) - p.vx) * k; p.vy += ((free ? n.y * top : 0) - p.vy) * k;
      if (free && n.a) r.act(p); p.x += p.vx * dt; p.y += p.vy * dt; p.speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy); p.st.dist += p.speed * dt;
      if (!r.slip) { p.x = clamp(p.x, F.x + R_KID, F.x + F.w - R_KID); p.y = clamp(p.y, F.y + R_KID, F.y + F.h - R_KID); }
      G.obstacles.forEach(function (o) { var dx = p.x - o.x, dy = p.y - o.y, d = Math.sqrt(dx * dx + dy * dy) || 1, m = o.r + R_KID - 4; if (d < m) { p.x = o.x + dx / d * m; p.y = o.y + dy / d * m; } });
    });
    for (i = 0; i < ps.length; i++) for (j = i + 1; j < ps.length; j++) { var a = ps[i], b = ps[j]; if (a.out || b.out) continue; var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < 54) { var q = (54 - d) / 2; a.x -= dx / d * q; a.y -= dy / d * q; b.x += dx / d * q; b.y += dy / d * q; if (r.hit) { var ad = a.dash > 0, bd = b.dash > 0; if (ad && b.safe <= 0 || ad && r.id === "cookie") r.hit(a, b); else if (bd && a.safe <= 0 || bd && r.id === "cookie") r.hit(b, a); } } }
    r.step(dt); G.fx = G.fx.filter(function (f) { f.t -= dt; if (f.vx != null) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === "drop") f.vy += 700 * dt; } else f.y -= 42 * dt; return f.t > 0; });
    if (G.time <= 0) endRound();
  }
  function text(s, x, y, size, col, al, edge) { g.font = "700 " + size + "px Atkinson"; g.textAlign = al || "center"; if (edge) { g.lineWidth = 6; g.lineJoin = "round"; g.strokeStyle = edge; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
  function draw() {
    var r = ROUNDS[G.round]; g.drawImage(yard, 0, 0); if (r.under) r.under(g, G.t);
    G.players.filter(function (p) { return !p.out; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (p) { if (p.safe > 0 && p.stun <= 0 && (G.t * 12 | 0) % 2) g.globalAlpha = .55; drawKid(g, p, p.x, p.y, G.t); g.globalAlpha = 1; text(p.name, p.x, p.y + 52, 20, "#fff", "center", DARK[p.color]); });
    if (r.over) r.over(g, G.t);
    G.fx.forEach(function (f) { g.globalAlpha = Math.max(0, f.t / f.m); if (f.k === "text") text(f.s, f.x, f.y, 32, f.c, "center", "#fff"); else circle(g, f.x, f.y, f.r, f.k === "drop" ? "#cfe8f7" : "#fff"); g.globalAlpha = 1; });
    g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); for (var i = 0; i < flakes; i++) { var s = snow[i]; g.moveTo(s.x + s.r, s.y); g.arc(s.x, s.y, s.r, 0, TAU); } g.fill();
    var n = G.players.length, w = 1060 / n; g.fillStyle = "#143328"; g.fillRect(0, 0, W, 60);
    G.players.forEach(function (p, i) { var x = 36 + i * w; g.fillStyle = COLORS[p.color][0]; g.fillRect(x, 13, w - 10, 38); g.fillStyle = "rgba(10,20,30,.42)"; g.fillRect(x, 13, w - 10, 38); g.fillStyle = COLORS[p.color][0]; g.fillRect(x, 45, w - 10, 6); g.save(); g.beginPath(); g.rect(x, 10, w - 62, 40); g.clip(); text(p.name, x + 9, 38, 22, "#fff", "left"); g.restore(); text(String(p.rs), x + w - 20, 39, 26, "#fff", "right"); });
    var left = Math.max(0, Math.ceil(G.time)); text(String(left), 1196, 46, 44, left <= 10 ? "#ffd15c" : "#fff");
  }
  var before = 0, acc = 0, lastTick = -1;
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(.1, (now - before) / 1000); before = now; G.t += dt; localInput(); music();
    if (dt > .03) { if (++slow > 90 && flakes > 0) { flakes = 0; } } else if (slow > 0) slow -= .5;
    G.players.forEach(function (p) { if (p.kind === "phone" && !p.bot && now - p.seen > 4000) p.away = true; });
    if (G.phase === "lobby") G.players.slice().forEach(function (p) { if (p.away && p.kind === "phone" && now - p.seen > 20000) removePlayer(p); });
    snow.forEach(function (s) { s.y += s.v * dt; s.x += Math.sin(G.t + s.v) * 12 * dt; if (s.y > H) { s.y = -5; s.x = rand(0, W); } });
    if (G.phase === "intro") { timer -= dt; draw(); var c = Math.ceil(timer), s = timer > 3 || FAST ? "" : String(c); if (s !== shown) { shown = s; $("#count").textContent = s; if (s) sfx("tick"); } if (timer <= 0) { phase("play", 0); acc = 0; lastTick = -1; sfx("go"); } }
    else if (G.phase === "play") { acc += dt; while (acc > 1 / 60 && G.phase === "play") { acc -= 1 / 60; step(1 / 60); } if (G.phase === "play") { draw(); var l = Math.ceil(G.time); if (l <= 5 && l !== lastTick && l > 0) { lastTick = l; sfx("tick"); } } }
    else if (G.phase === "scores") { timer -= dt; if (timer <= 0) nextRound(); }
  }
  G.api = { add: addPlayer, start: pressStart, step: step, lobby: lobby, readPad: readPad };
  function begin() { audio(); lobby(); openRoom(); try { if (!IS_CAST && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); } catch (e) {} if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(function () {}); }
  $("#big").onclick = begin; requestAnimationFrame(frame);
  if (IS_CAST) { begin(); startCast(); }
})();
