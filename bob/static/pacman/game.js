// ── 바오밥 미로 탈출 — game.js (v2 리디자인) ──────────────────
"use strict";

// ── Map ───────────────────────────────────────────────────
// 15×15 compact maze
const COLS = 15, ROWS = 15, TILE = 28;
const W = 1, P = 0;

const BASE_MAP = [
  [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
  [W,P,P,P,P,P,P,W,P,P,P,P,P,P,W],
  [W,P,W,W,W,P,P,W,P,P,W,W,W,P,W],
  [W,P,P,P,P,P,P,P,P,P,P,P,P,P,W],
  [W,P,W,P,W,W,P,P,P,W,W,P,W,P,W],
  [W,P,W,P,P,P,P,P,P,P,P,P,W,P,W],
  [W,P,P,P,W,P,W,P,W,P,W,P,P,P,W],
  [W,W,P,P,P,P,P,P,P,P,P,P,P,W,W],
  [W,P,P,P,W,P,W,P,W,P,W,P,P,P,W],
  [W,P,W,P,P,P,P,P,P,P,P,P,W,P,W],
  [W,P,W,P,W,W,P,P,P,W,W,P,W,P,W],
  [W,P,P,P,P,P,P,P,P,P,P,P,P,P,W],
  [W,P,W,W,W,P,P,W,P,P,W,W,W,P,W],
  [W,P,P,P,P,P,P,W,P,P,P,P,P,P,W],
  [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
];

// Spawnable path positions (excluding player start [7,7])
const ALL_PATHS = [];
for (let r = 0; r < ROWS; r++)
  for (let c = 0; c < COLS; c++)
    if (BASE_MAP[r][c] === P && !(r === 7 && c === 7))
      ALL_PATHS.push([r, c]);

// Rose positions (fixed, fewer)
const ROSE_POSITIONS = [
  [1,4],[3,1],[3,13],[5,7],[7,3],
  [7,11],[9,1],[11,7],[13,4],[13,10],
];

// ── Level Config ──────────────────────────────────────────
//  total: total baobabs this level
//  wave: trees per wave
//  interval: ms between waves
//  growTime: ms for sprout→young, young→mature
const LEVELS = [
  null, // index 0 unused
  { total: 15, wave: 3, interval: 6000, growTime: 14000, label: "레벨 1 — 새싹이 돋아나요" },
  { total: 22, wave: 4, interval: 5000, growTime: 11000, label: "레벨 2 — 점점 빠르게" },
  { total: 30, wave: 5, interval: 4000, growTime: 9000,  label: "레벨 3 — 마지막 결전" },
];

const MAX_WALL = 10;
const MOVE_INTERVAL = 150; // ms between held-key moves

// ── State ─────────────────────────────────────────────────
let canvas, ctx;
let map = [];
let player = {r:7, c:7};
let baobabs = [];      // {r, c, stage, timer, hp, spawnTime}
let roses = [];
let level = 1, hp = 10, score = 0, wallCount = 0;
let gameState = "title";
let lastTime = 0, animFrame = 0;
let moveTimer = 0, damageFlash = 0;
let scorePopups = [];
let keysHeld = new Set();
let offsetX = 0, offsetY = 0;

// Wave state
let spawned = 0;       // how many baobabs spawned so far
let waveTimer = 0;     // time until next wave
let usedPositions = new Set(); // track occupied positions

// ── Init ──────────────────────────────────────────────────
function init() {
  canvas = document.getElementById("canvas");
  ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    recalcOffset();
  });
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);

  document.querySelectorAll(".dpad-btn").forEach(btn => {
    const fn = () => {
      const d = btn.dataset.dir;
      if (d === "up")    tryMove(-1, 0);
      if (d === "down")  tryMove(1, 0);
      if (d === "left")  tryMove(0, -1);
      if (d === "right") tryMove(0, 1);
    };
    btn.addEventListener("touchstart", e => { e.preventDefault(); fn(); });
    btn.addEventListener("mousedown", fn);
  });

  resetMap();
  recalcOffset();
  requestAnimationFrame(loop);
}

function recalcOffset() {
  offsetX = Math.floor((canvas.width - COLS * TILE) / 2);
  offsetY = Math.floor((canvas.height - ROWS * TILE) / 2);
}

// ── Setup ─────────────────────────────────────────────────
function resetMap() {
  map = BASE_MAP.map(r => [...r]);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickSpawnPos() {
  const available = ALL_PATHS.filter(([r, c]) => {
    if (usedPositions.has(r + "," + c)) return false;
    if (r === player.r && c === player.c) return false;
    if (roses.some(rose => rose.r === r && rose.c === c && rose.alive)) return false;
    return true;
  });
  if (available.length === 0) return null;
  const pick = available[Math.floor(Math.random() * available.length)];
  usedPositions.add(pick[0] + "," + pick[1]);
  return pick;
}

function spawnWave() {
  const cfg = LEVELS[Math.min(level, 3)];
  const remaining = cfg.total - spawned;
  if (remaining <= 0) return;
  const count = Math.min(cfg.wave, remaining);

  for (let i = 0; i < count; i++) {
    const pos = pickSpawnPos();
    if (!pos) break;
    baobabs.push({r: pos[0], c: pos[1], stage: 0, timer: 0, hp: 1});
    spawned++;
  }
}

function spawnRoses() {
  roses = [];
  for (const [r, c] of ROSE_POSITIONS) {
    if (map[r][c] === W) continue;
    roses.push({r, c, alive: true, respawnTimer: 0});
  }
}

function startGame() {
  level = 1; hp = 10; score = 0; scorePopups = [];
  startLevel();
  gameState = "playing";
  document.getElementById("hud").style.display = "block";
}

function startLevel() {
  resetMap();
  player.r = 7; player.c = 7;
  wallCount = 0; damageFlash = 0;
  baobabs = []; spawned = 0;
  usedPositions = new Set();
  moveTimer = 0;
  spawnRoses();
  // First wave appears after a short delay
  waveTimer = 2000;
  updateHUD();
}

// ── Input ─────────────────────────────────────────────────
function keyToDir(k) {
  if (k === "ArrowUp"    || k === "w") return {dr:-1, dc:0};
  if (k === "ArrowDown"  || k === "s") return {dr:1, dc:0};
  if (k === "ArrowLeft"  || k === "a") return {dr:0, dc:-1};
  if (k === "ArrowRight" || k === "d") return {dr:0, dc:1};
  return null;
}

function onKeyDown(e) {
  if (gameState === "title") {
    const dir = keyToDir(e.key);
    if (dir || e.key === "Enter" || e.key === " ") { e.preventDefault(); startGame(); }
    return;
  }
  if ((gameState === "gameover" || gameState === "win" || gameState === "levelClear")
      && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    if (gameState === "levelClear") { level++; startLevel(); gameState = "playing"; }
    else startGame();
    return;
  }
  const dir = keyToDir(e.key);
  if (dir) {
    e.preventDefault();
    if (!keysHeld.has(e.key)) {
      keysHeld.add(e.key);
      if (gameState === "playing") { tryMove(dir.dr, dir.dc); moveTimer = MOVE_INTERVAL; }
    }
  }
}

function onKeyUp(e) { keysHeld.delete(e.key); }

// ── Movement & Collision ──────────────────────────────────
function tryMove(dr, dc) {
  if (gameState !== "playing") return;
  const nr = player.r + dr, nc = player.c + dc;
  if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return;
  if (map[nr][nc] === W) return;

  const bi = baobabs.findIndex(b => b.r === nr && b.c === nc && b.stage < 2);
  if (bi >= 0) {
    const b = baobabs[bi];
    b.hp--;
    const pts = (b.stage + 1) * 10;
    if (b.hp <= 0) {
      score += pts;
      addPopup("+" + pts, nc, nr);
      usedPositions.delete(b.r + "," + b.c);
      baobabs.splice(bi, 1);
      player.r = nr; player.c = nc;
    } else {
      addPopup("\u00D7" + b.hp, nc, nr);
    }
  } else {
    player.r = nr; player.c = nc;
  }

  // Rose
  for (const rose of roses) {
    if (rose.alive && rose.r === player.r && rose.c === player.c) {
      rose.alive = false; rose.respawnTimer = 3000;
      hp = Math.max(0, hp - 1); damageFlash = 300;
      addPopup("-1", player.c, player.r);
      if (hp <= 0) { gameState = "gameover"; return; }
    }
  }

  updateHUD();
  checkWin();
}

function addPopup(text, c, r) {
  scorePopups.push({text, x: offsetX + c*TILE + TILE/2, y: offsetY + r*TILE, timer: 800});
}

function checkWin() {
  const cfg = LEVELS[Math.min(level, 3)];
  const alive = baobabs.filter(b => b.stage < 2).length;
  if (spawned >= cfg.total && alive === 0) {
    gameState = level >= 3 ? "win" : "levelClear";
  }
}

// ── Update ────────────────────────────────────────────────
function update(dt) {
  animFrame++;
  if (damageFlash > 0) damageFlash -= dt;

  for (let i = scorePopups.length - 1; i >= 0; i--) {
    scorePopups[i].timer -= dt;
    scorePopups[i].y -= dt * 0.04;
    if (scorePopups[i].timer <= 0) scorePopups.splice(i, 1);
  }

  if (gameState !== "playing") return;

  // Held-key repeat
  moveTimer -= dt;
  if (moveTimer <= 0) {
    for (const k of ["ArrowUp","w","ArrowDown","s","ArrowLeft","a","ArrowRight","d"]) {
      if (keysHeld.has(k)) {
        const dir = keyToDir(k);
        if (dir) tryMove(dir.dr, dir.dc);
        break;
      }
    }
    moveTimer = MOVE_INTERVAL;
  }

  // Wave spawning
  const cfg = LEVELS[Math.min(level, 3)];
  if (spawned < cfg.total) {
    waveTimer -= dt;
    if (waveTimer <= 0) {
      spawnWave();
      waveTimer = cfg.interval;
    }
  }

  // Baobab growth
  for (const b of baobabs) {
    if (b.stage >= 2) continue;
    b.timer += dt;
    if (b.timer >= cfg.growTime) {
      b.timer = 0;
      b.stage++;
      if (b.stage === 1) b.hp = 2;
      else if (b.stage === 2) {
        map[b.r][b.c] = W;
        wallCount++;
        updateHUD();
        if (wallCount >= MAX_WALL) { gameState = "gameover"; return; }
      }
    }
  }

  // Rose respawn
  for (const rose of roses) {
    if (!rose.alive) {
      rose.respawnTimer -= dt;
      if (rose.respawnTimer <= 0) rose.alive = true;
    }
  }

  updateHUD();
}

// ── HUD ───────────────────────────────────────────────────
function updateHUD() {
  const pct = Math.max(0, hp);
  const col = pct > 6 ? "#4caf50" : pct > 3 ? "#ff9800" : "#f44336";
  const fill = document.getElementById("hpFill");
  if (!fill) return;
  fill.style.width = pct + "%";
  fill.style.backgroundColor = col;
  const hpText = document.getElementById("hpText");
  if (hpText) hpText.textContent = hp;
  const hudScore = document.getElementById("hudScore");
  if (hudScore) hudScore.textContent = "\u2B50 " + score;
  const hudLevel = document.getElementById("hudLevel");
  if (hudLevel) hudLevel.textContent = "\uB808\uBCA8 " + level;
  const hudBaobab = document.getElementById("hudBaobab");
  if (hudBaobab) hudBaobab.textContent = "\uD83C\uDF33 " + wallCount + "/" + MAX_WALL;
  const cfg = LEVELS[Math.min(level, 3)];
  const alive = baobabs.filter(b => b.stage < 2).length;
  const remaining = (cfg ? cfg.total - spawned : 0) + alive;
  const hudRem = document.getElementById("hudRemaining");
  if (hudRem) hudRem.textContent = "\uD83C\uDF31 " + remaining;
}

// ── Render ────────────────────────────────────────────────
function render() {
  const cw = canvas.width, ch = canvas.height;
  ctx.fillStyle = "#0a0a2e";
  ctx.fillRect(0, 0, cw, ch);

  if (gameState === "title") { renderTitle(cw, ch); return; }

  // Damage flash
  if (damageFlash > 0) {
    ctx.fillStyle = `rgba(244,67,54,${Math.min(damageFlash/600, 0.3)})`;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Maze
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = offsetX + c*TILE, y = offsetY + r*TILE;
      if (map[r][c] === W) {
        if (baobabs.some(b => b.r===r && b.c===c && b.stage===2))
          drawMatureTree(x, y);
        else drawWall(x, y);
      } else drawPath(x, y);
    }
  }

  // Roses
  for (const rose of roses)
    if (rose.alive) drawRose(offsetX + rose.c*TILE, offsetY + rose.r*TILE);

  // Baobabs
  for (const b of baobabs) {
    const x = offsetX + b.c*TILE, y = offsetY + b.r*TILE;
    if (b.stage === 0) drawSprout(x, y, b);
    else if (b.stage === 1) drawYoung(x, y, b);
  }

  // Player
  drawPlayer(offsetX + player.c*TILE, offsetY + player.r*TILE);

  // Popups
  ctx.textAlign = "center";
  for (const p of scorePopups) {
    ctx.fillStyle = `rgba(255,215,0,${Math.min(1, p.timer/400)})`;
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(p.text, p.x, p.y);
  }

  // Wave indicator — next spawn countdown
  if (gameState === "playing") {
    const cfg = LEVELS[Math.min(level, 3)];
    if (spawned < cfg.total) {
      const secs = Math.ceil(waveTimer / 1000);
      ctx.fillStyle = "rgba(255,180,0,0.6)";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("다음 웨이브: " + secs + "s (" + (cfg.total - spawned) + " 남음)", offsetX + 4, offsetY - 6);
    }
  }

  // End overlays
  if (gameState === "gameover") renderOverlay("게임 오버", getGameOverMsg(), "Enter: 다시 시작");
  if (gameState === "win") renderOverlay("승리!", "모든 바오밥을 제거했습니다!\n\u2B50 " + score + "\uC810", "Enter: 다시 하기");
  if (gameState === "levelClear") renderOverlay(cfg_label(), "\u2B50 " + score + "\uC810", "Enter: 다음 \uB808\uBCA8");
}

function cfg_label() { return "\uB808\uBCA8 " + level + " \uD074\uB9AC\uC5B4!"; }

function getGameOverMsg() {
  if (wallCount >= MAX_WALL) return "\uC131\uBBF9 " + wallCount + "\uAC1C \u2014 \uBCC4\uC774 \uB4A4\uB36E\uC600\uC2B5\uB2C8\uB2E4.\n\u2B50 " + score + "\uC810";
  return "\uCCB4\uB825\uC774 \uBAA8\uB450 \uC18C\uC9C4\uB418\uC5C8\uC2B5\uB2C8\uB2E4.\n\u2B50 " + score + "\uC810";
}

// ── Title Screen ──────────────────────────────────────────
function renderTitle(cw, ch) {
  const cx = cw/2, cy = ch/2;

  // Stars
  for (let i = 0; i < 25; i++) {
    const sx = (i*137+23) % cw, sy = (i*89+47) % ch;
    const op = 0.3 + Math.sin(animFrame*0.02+i)*0.3;
    ctx.fillStyle = `rgba(255,255,255,${op})`;
    ctx.beginPath(); ctx.arc(sx, sy, 0.8+(i%3)*0.4, 0, Math.PI*2); ctx.fill();
  }

  // Tree icon
  ctx.save(); ctx.translate(cx, cy - 110);
  ctx.rotate(Math.sin(animFrame*0.03)*3*Math.PI/180);
  ctx.fillStyle = "#5D4037"; ctx.fillRect(-6,-10,12,50);
  ctx.strokeStyle = "#5D4037"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-6,10); ctx.lineTo(-18,0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6,10); ctx.lineTo(18,0); ctx.stroke();
  ctx.fillStyle = "#2E7D32";
  ctx.beginPath(); ctx.ellipse(0,-20,28,16,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#388E3C";
  ctx.beginPath(); ctx.ellipse(-12,-24,14,10,0,0,Math.PI*2); ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 26px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  ctx.fillText("\uBC14\uC624\uBC25 \uBBF8\uB85C \uD0C8\uCD9C", cx, cy - 20);

  ctx.fillStyle = "#c0c8e0";
  ctx.font = "13px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  const lines = [
    "\uC18C\uD589\uC131 B-612\uC758 \uBBF8\uB85C\uC5D0\uC11C \uBC14\uC624\uBC25\uB098\uBB34\uB97C \uC81C\uAC70\uD558\uC138\uC694!",
    "",
    "\uD83C\uDF31 \uB0A0\uB9C8\uB2E4 \uBA87 \uADF8\uB8F9\uC758 \uBC14\uC624\uBC25\uC774 \uC790\uB77C\uB098\uC694",
    "\uD83C\uDF31 \uC0C8\uC2EF(1\uD0C0) \u2192 \uC5B4\uB9B0 \uB098\uBB34(2\uD0C0) \u2192 \uC131\uBBF9(\uBCBD)",
    "\uD83C\uDF38 \uC7A5\uBBF8\uB97C \uBC1F\uC73C\uBA74 \uCCB4\uB825 -5",
    "",
    "\uC2B9\uB9AC: \uBAA8\uB4E0 \uBC14\uC624\uBC25 \uC81C\uAC70 | \uD328\uBC30: \uC131\uBBF9 10\uAC1C+ \uB610\uB294 \uCCB4\uB825 0",
  ];
  lines.forEach((l, i) => ctx.fillText(l, cx, cy + 20 + i*22));

  if (Math.sin(animFrame*0.06) > -0.3) {
    ctx.fillStyle = "#ffd700";
    ctx.font = "bold 17px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.fillText("\uC544\uBB34 \uD0A4\uB098 \uB20C\uB7EC \uC2DC\uC791", cx, cy + 210);
  }
}

function renderOverlay(title, body, hint) {
  const cx = canvas.width/2, cy = canvas.height/2;
  ctx.fillStyle = "rgba(10,10,46,0.85)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 26px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  ctx.fillText(title, cx, cy - 40);

  ctx.fillStyle = "#e0e0e0";
  ctx.font = "15px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  body.split("\n").forEach((l, i) => ctx.fillText(l, cx, cy + 10 + i*24));

  if (Math.sin(animFrame*0.06) > -0.3) {
    ctx.fillStyle = "#aaa";
    ctx.font = "13px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    ctx.fillText(hint, cx, cy + 80);
  }
}

// ── Drawing Primitives ────────────────────────────────────
function drawWall(x, y) {
  ctx.fillStyle = "#1a2244";
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = "#253060"; ctx.lineWidth = 0.5;
  ctx.strokeRect(x+0.5, y+0.5, TILE-1, TILE-1);
}

function drawPath(x, y) {
  ctx.fillStyle = "#0d0d30";
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = "#161638";
  ctx.beginPath(); ctx.arc(x+TILE/2, y+TILE/2, 1.2, 0, Math.PI*2); ctx.fill();
}

function drawSprout(x, y, b) {
  const cx = x+TILE/2, by = y+TILE-3;
  ctx.save(); ctx.translate(cx, by);
  ctx.rotate(Math.sin(animFrame*0.05+b.r*0.7+b.c*0.3)*1.5*Math.PI/180);
  ctx.strokeStyle = "#4CAF50"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-10); ctx.stroke();
  ctx.fillStyle = "#66BB6A";
  ctx.beginPath(); ctx.ellipse(-4,-12,4,2.5,-0.4,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4,-14,4,2.5,0.4,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#81C784";
  ctx.beginPath(); ctx.ellipse(0,-16,2.5,4,0,0,Math.PI*2); ctx.fill();
  ctx.restore();
  // growth bar
  const cfg = LEVELS[Math.min(level, 3)];
  const p = b.timer / cfg.growTime;
  if (p > 0.4) {
    ctx.fillStyle = `rgba(255,152,0,${(p-0.4)*1.2})`;
    ctx.fillRect(x+2, y+TILE-2, (TILE-4)*p, 2);
  }
}

function drawYoung(x, y, b) {
  const cx = x+TILE/2, by = y+TILE-3;
  ctx.save(); ctx.translate(cx, by);
  ctx.rotate(Math.sin(animFrame*0.04+b.c*0.5+b.r*0.3)*2.5*Math.PI/180);
  ctx.fillStyle = "#8D6E63"; ctx.fillRect(-2,-18,4,18);
  ctx.fillStyle = "#4CAF50";
  ctx.beginPath(); ctx.ellipse(0,-22,9,7,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#66BB6A";
  ctx.beginPath(); ctx.ellipse(-4,-24,5,4,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4,-23,4,3,0,0,Math.PI*2); ctx.fill();
  ctx.restore();
  // HP indicator
  ctx.fillStyle = "rgba(255,200,0,0.8)";
  ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("\u00D7" + b.hp, cx, y+4);
  // growth bar
  const cfg = LEVELS[Math.min(level, 3)];
  const p = b.timer / cfg.growTime;
  if (p > 0.4) {
    ctx.fillStyle = `rgba(244,67,54,${(p-0.4)*1.2})`;
    ctx.fillRect(x+2, y+TILE-2, (TILE-4)*p, 2);
  }
}

function drawMatureTree(x, y) {
  const cx = x+TILE/2, by = y+TILE;
  ctx.save(); ctx.translate(cx, by);
  ctx.rotate(Math.sin(animFrame*0.03+x*0.1)*3*Math.PI/180);
  ctx.fillStyle = "#5D4037"; ctx.fillRect(-4,-24,8,24);
  ctx.strokeStyle = "#5D4037"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-4,-20); ctx.lineTo(-10,-16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4,-20); ctx.lineTo(10,-16); ctx.stroke();
  ctx.fillStyle = "#2E7D32";
  ctx.beginPath(); ctx.ellipse(0,-26,11,7,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#388E3C";
  ctx.beginPath(); ctx.ellipse(-5,-28,6,4,0,0,Math.PI*2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = `rgba(244,67,54,${0.3+Math.sin(animFrame*0.08)*0.15})`;
  ctx.lineWidth = 2; ctx.strokeRect(x+1, y+1, TILE-2, TILE-2);
}

function drawRose(x, y) {
  const cx = x+TILE/2, cy = y+TILE/2;
  ctx.save(); ctx.translate(cx, cy);
  ctx.scale(1+Math.sin(animFrame*0.06)*0.08, 1+Math.sin(animFrame*0.06)*0.08);
  ctx.strokeStyle = "#388E3C"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0,5); ctx.lineTo(0,-1); ctx.stroke();
  ctx.fillStyle = "#E91E63";
  ctx.beginPath(); ctx.arc(0,-3,3.5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#F06292";
  ctx.beginPath(); ctx.arc(-1.5,-5,2,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(1.5,-4,2,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

function drawPlayer(x, y) {
  const cx = x+TILE/2, cy = y+TILE/2;
  ctx.save(); ctx.translate(cx, cy + Math.sin(animFrame*0.1)*1.2);
  ctx.fillStyle = "#42A5F5";
  ctx.beginPath(); ctx.ellipse(0,2,7,5,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#FFCC80";
  ctx.beginPath(); ctx.arc(0,-3,5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#FFD54F";
  ctx.beginPath(); ctx.arc(0,-6,4.5,Math.PI,0); ctx.fill();
  ctx.fillStyle = "#7C4DFF";
  ctx.fillRect(-5,0,10,2.5); ctx.fillRect(3,0,2.5,6);
  ctx.restore();
}

// ── Loop ──────────────────────────────────────────────────
function loop(ts) {
  const dt = lastTime ? ts - lastTime : 16;
  lastTime = ts;
  update(Math.min(dt, 100));
  render();
  requestAnimationFrame(loop);
}

// ── Boot ──────────────────────────────────────────────────
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
