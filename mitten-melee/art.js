/* Drawing: the knitted background, the snowy yard, and the players. */
var W = 1280, H = 720, F = { x: 40, y: 92, w: 1200, h: 600 };
var COLORS = [["#d7352c", "Red"], ["#2467c9", "Blue"], ["#f0b429", "Yellow"], ["#2f8f4e", "Green"], ["#8a45b8", "Purple"], ["#ee7a1c", "Orange"], ["#e8649f", "Pink"], ["#1b9aa3", "Teal"]];
var TAU = Math.PI * 2;
function newCanvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function circle(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function oval(g, x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function mix(hex, to, k) { var o = "#"; for (var i = 1; i < 7; i += 2) { var a = parseInt(hex.substr(i, 2), 16), b = parseInt(to.substr(i, 2), 16), v = Math.round(a + (b - a) * k).toString(16); o += v.length < 2 ? "0" + v : v; } return o; }
var DARK = COLORS.map(function (c) { return mix(c[0], "#101828", .32); }), LIGHT = COLORS.map(function (c) { return mix(c[0], "#ffffff", .35); });

var MOTIF = [
  "................", "c...c...c...c...", ".c.c.c.c.c.c.c.c", "..c...c...c...c.", "................", "gggggggggggggggg",
  "g.......c.......", "g..c....c....c..", "g...c...c...c...", "g.c..c..c..c..c.", "g..c..c.c.c..c..", "g...c..ccc..c...", "g.....cc.cc.....",
  "gcccccc...cccccc", "g.....cc.cc.....", "g...c..ccc..c...", "g..c..c.c.c..c..", "g.c..c..c..c..c.", "g...c...c...c...", "g..c....c....c..", "g.......c.......",
  "gggggggggggggggg", "................", "..c...c...c...c.", ".c.c.c.c.c.c.c.c", "c...c...c...c...", "................", "................", "....c.......c...", "................"];
function drawKnit(cv) {
  var g = cv.getContext("2d"), sw = 10, sh = 10, cols = { ".": "#a32722", c: "#f1e5cb", g: "#1c4f3e" };
  g.fillStyle = "#74160f"; g.fillRect(0, 0, W, H);
  for (var r = 0; r * sh < H + sh; r++) for (var c = 0; c * sw < W; c++) {
    var row = MOTIF[r % MOTIF.length], ch = row[c % 16]; if (ch === "g" && row !== "gggggggggggggggg") ch = ".";
    g.strokeStyle = cols[ch]; g.lineWidth = 4.2; g.lineCap = "round"; g.beginPath();
    g.moveTo(c * sw + 1.5, r * sh - 3); g.lineTo(c * sw + 5, r * sh + 4); g.lineTo(c * sw + 8.5, r * sh - 3); g.stroke();
  }
}
function drawTree(g, x, y, s) {
  oval(g, x + 5, y + 5, 34 * s, 13 * s, "rgba(40,70,100,.25)"); g.fillStyle = "#5b3a22"; g.fillRect(x - 5 * s, y - 12 * s, 10 * s, 16 * s);
  for (var i = 0; i < 3; i++) { var yy = y - 8 * s - i * 21 * s, w = (34 - i * 8) * s; g.fillStyle = i % 2 ? "#236049" : "#1c4f3e"; g.beginPath(); g.moveTo(x - w, yy); g.lineTo(x, yy - 38 * s); g.lineTo(x + w, yy); g.fill();
    g.fillStyle = "#f4f9fd"; g.beginPath(); g.moveTo(x - w * .42, yy - 22 * s); g.lineTo(x, yy - 38 * s); g.lineTo(x + w * .42, yy - 22 * s); g.lineTo(x + w * .14, yy - 17 * s); g.lineTo(x - w * .12, yy - 23 * s); g.fill(); }
}
function drawSnowman(g, x, y) {
  oval(g, x + 4, y + 12, 36, 13, "rgba(40,70,100,.25)"); circle(g, x, y, 31, "#c9dbea"); circle(g, x - 3, y - 4, 28, "#fff"); circle(g, x, y - 36, 21, "#c9dbea"); circle(g, x - 2, y - 38, 19, "#fff");
  g.fillStyle = "#a32722"; g.fillRect(x - 20, y - 26, 40, 9); g.fillRect(x + 8, y - 24, 9, 26);
  circle(g, x - 7, y - 42, 2.8, "#222"); circle(g, x + 6, y - 42, 2.8, "#222"); g.fillStyle = "#ee7a1c"; g.beginPath(); g.moveTo(x - 1, y - 39); g.lineTo(x + 17, y - 34); g.lineTo(x - 1, y - 33); g.fill();
  g.fillStyle = "#26312c"; g.fillRect(x - 19, y - 59, 38, 6); g.fillRect(x - 12, y - 78, 24, 21);
}
/* The yard is painted once per round, not every frame. */
function paintYard(cv, obstacles, water) {
  var g = cv.getContext("2d"), i, x;
  g.fillStyle = "#143328"; g.fillRect(0, 0, W, H);
  g.fillStyle = water ? "#1f5f86" : "#e3edf5"; g.fillRect(16, 74, W - 32, H - 84);
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (i = 0; i < 90; i++) { x = 30 + rnd() * 1210; var y = 90 + rnd() * 600; g.strokeStyle = water ? "rgba(255,255,255,.13)" : "rgba(120,155,190,.28)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9 + rnd() * 14, 3.5, 5.6); g.stroke(); }
  for (x = 16; x < W - 16; x += 26) { [74, H - 16].forEach(function (yy) { g.fillStyle = "#8a5a35"; g.fillRect(x + 2, yy - 12, 20, 24); oval(g, x + 12, yy - 12, 11, 5, "#fff"); }); }
  obstacles.forEach(function (o) { if (o.kind === "tree") drawTree(g, o.x, o.y + 12, 1.15); else drawSnowman(g, o.x, o.y); });
}
/* One bundled-up player. (x, y) is the middle of the coat. */
function drawKid(g, p, x, y, t) {
  var c = COLORS[p.color][0], d = DARK[p.color], l = LIGHT[p.color], fx = Math.cos(p.dir), fy = Math.sin(p.dir);
  var moving = p.speed > 40, step = moving ? Math.sin(t * 15 + p.color) * 5 : 0, bob = moving ? Math.abs(step) * .5 : 0;
  oval(g, x + 3, y + 23, 26, 10, "rgba(30,60,90,.3)");
  g.save(); g.translate(x, y - bob); if (p.stun > 0) g.rotate(Math.sin(t * 30) * .2 + .5);
  oval(g, -9, 21 + step * .6, 9, 7, "#3a2a20"); oval(g, 9, 21 - step * .6, 9, 7, "#3a2a20");
  if (fy < -.3) circle(g, fx * 24, 4 + fy * 8, 8, l);
  oval(g, 0, 7, 23, 19, d); oval(g, -2, 5, 21, 17, c);
  circle(g, -22, 7 + step, 7.5, l); circle(g, 22, 7 - step, 7.5, l);
  circle(g, 0, -15, 19, d);                                   /* hood */
  if (fy > -.55) { oval(g, fx * 5, -12 + fy * 2, 15, 13, "#f3c9a5"); var ex = fx * 8, ey = -13 + fy * 2;
    if (p.stun > 0) { g.strokeStyle = "#26312c"; g.lineWidth = 2.5; g.beginPath(); [-6, 6].forEach(function (q) { g.moveTo(ex + q - 3, ey - 3); g.lineTo(ex + q + 3, ey + 3); g.moveTo(ex + q + 3, ey - 3); g.lineTo(ex + q - 3, ey + 3); }); g.stroke(); }
    else { circle(g, ex - 5.5, ey, 2.7, "#26312c"); circle(g, ex + 5.5, ey, 2.7, "#26312c"); }
    circle(g, ex, ey + 6, 2.5, "#e0826a"); }
  g.fillStyle = c; g.beginPath(); g.arc(0, -19, 19, Math.PI, 0); g.fill();
  g.fillStyle = p.color % 2 ? "#fff" : l; g.fillRect(-20, -23, 40, 7);
  if (p.color % 4 > 1) { g.fillStyle = "#fff"; g.fillRect(-14, -32, 28, 4); }
  circle(g, 0, -40, 7.5, "#fff"); circle(g, 2, -39, 5, l);
  g.restore();
}
function drawMitten(g, x, y, col, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-.25); oval(g, 3, 15, 13, 5, "rgba(30,60,90,.25)");
  oval(g, 0, -4, 11, 13, col); oval(g, 11, 1, 5, 7.5, col); g.fillStyle = "#fff"; g.fillRect(-10, 6, 19, 7); g.restore();
}
function drawCookie(g, x, y, s) {
  circle(g, x, y, 19 * s, "#8c5426"); circle(g, x - 1, y - 2, 17 * s, "#c98a47"); [[-7, -6], [5, -8], [8, 4], [-3, 6], [-10, 3], [1, -1]].forEach(function (q) { circle(g, x + q[0] * s, y + q[1] * s, 2.9 * s, "#4d2a14"); });
}
