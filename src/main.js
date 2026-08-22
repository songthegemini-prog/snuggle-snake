import './style.css'

document.querySelector('#app').innerHTML = `
  <main class="game-shell">
    <header class="topbar"><div class="brand-lockup"><span class="brand-mark">✦</span><span>snuggle snake</span></div><div class="top-actions"><span class="tiny-note">โหมดพักใจ</span><button class="icon-button" id="soundButton" type="button" aria-label="เปิดหรือปิดเสียง">♪</button></div></header>
    <section class="intro"><div><p class="eyebrow">เกมงูจิบิแสนละมุน</p><h1>เก็บขนมให้ครบ<br><em>แล้วโตไปด้วยกัน</em></h1></div><div class="mascot" aria-hidden="true">૮ ˶ᵔ ᵕ ᵔ˶ ა</div></section>
    <section class="play-layout">
      <aside class="score-panel"><div class="panel-label">คะแนนของฉัน</div><div class="score-value" id="score">000</div><div class="stat-row"><span>สถิติสูงสุด</span><strong id="best">000</strong></div><div class="stat-row"><span>เลเวล</span><strong id="level">01</strong></div><div class="stat-row"><span>ความเร็ว</span><strong id="speed">ชิล ๆ</strong></div><div class="divider"></div><p class="tip"><span>✿</span> ทุก 5 ชิ้น น้องงูจะไวขึ้นอีกนิดนะ</p></aside>
      <div class="board-wrap"><div class="board-frame"><canvas id="gameCanvas" width="540" height="540" aria-label="กระดานเกมงู"></canvas><div class="game-message" id="gameMessage"><span class="message-sparkle">✦</span><strong id="messageTitle">พร้อมเล่นหรือยัง?</strong><small id="messageText">กดปุ่มเริ่ม แล้วพาน้องงูไปเก็บขนมกัน</small></div></div><div class="board-foot"><span><i class="dot dot-pink"></i> จุดหมายของวันนี้: <b>เก็บให้ได้ 10 ชิ้น</b></span><span class="status" id="status">พักอยู่</span></div></div>
      <aside class="control-panel"><div class="panel-label">วิธีบังคับ</div><div class="key-hint"><span>ใช้ปุ่มลูกศร</span><kbd>↑ ↓ ← →</kbd></div><div class="d-pad"><button data-direction="up" aria-label="ขึ้น">↑</button><div><button data-direction="left" aria-label="ซ้าย">←</button><button data-direction="down" aria-label="ลง">↓</button><button data-direction="right" aria-label="ขวา">→</button></div></div><button class="primary-button" id="startButton" type="button"><span>▶</span> เริ่มเกม</button><button class="secondary-button" id="pauseButton" type="button" disabled><span>Ⅱ</span> พักเกม</button><div class="theme-picker"><div class="theme-label">เลือกสีธีม</div><div class="swatches"><button class="swatch swatch-mint" data-theme="mint" aria-label="ธีมมิ้นต์"></button><button class="swatch swatch-lilac" data-theme="lilac" aria-label="ธีมไลแลค"></button><button class="swatch swatch-peach" data-theme="peach" aria-label="ธีมพีช"></button></div></div></aside>
    </section>
    <footer><span>made with soft feelings</span><span>ขยับตัวเบา ๆ แล้วไปกันเลย ♡</span></footer>
  </main>
`

const canvas = document.querySelector('#gameCanvas')
const context = canvas.getContext('2d')
const gridSize = 18
const tileSize = canvas.width / gridSize
let snake = []
let food = { x: 12, y: 8 }
let direction = { x: 1, y: 0 }
let nextDirection = { ...direction }
let score = 0
let running = false
let paused = false
let timer
let soundOn = true
const bestKey = 'snuggle-snake-best'
const scoreElement = document.querySelector('#score')
const bestElement = document.querySelector('#best')
const levelElement = document.querySelector('#level')
const speedElement = document.querySelector('#speed')
const statusElement = document.querySelector('#status')
const message = document.querySelector('#gameMessage')
const messageTitle = document.querySelector('#messageTitle')
const messageText = document.querySelector('#messageText')
const startButton = document.querySelector('#startButton')
const pauseButton = document.querySelector('#pauseButton')
const themes = {
  mint: { cream: '#fff8ed', paper: '#fffdf8', line: '#efe2d2', grid: '#f6e9d9', snake: '#a9d4c8', head: '#8ebec3', food: '#f28d9b', leaf: '#84b987', accent: '#ef8f9a' },
  lilac: { cream: '#f9f4ff', paper: '#fffaff', line: '#e9ddf1', grid: '#eee3f3', snake: '#cdb9df', head: '#a892c5', food: '#f19cb8', leaf: '#94bdad', accent: '#b58fd0' },
  peach: { cream: '#fff5eb', paper: '#fffdf8', line: '#f3ded0', grid: '#f8e6d8', snake: '#efb894', head: '#df987d', food: '#f58fa0', leaf: '#9abb8f', accent: '#e9987f' },
}
let currentTheme = localStorage.getItem('snuggle-snake-theme') || 'mint'

function resetGame() { snake = [{ x: 7, y: 9 }, { x: 6, y: 9 }, { x: 5, y: 9 }]; direction = { x: 1, y: 0 }; nextDirection = { ...direction }; score = 0; food = placeFood(); updateStats(); draw() }
function placeFood() { let next; do next = { x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize) }; while (snake.some((segment) => segment.x === next.x && segment.y === next.y)); return next }
function getSpeed() { return Math.max(75, 175 - Math.floor(score / 5) * 14) }
function updateStats() { scoreElement.textContent = String(score).padStart(3, '0'); bestElement.textContent = String(Math.max(score, Number(localStorage.getItem(bestKey) || 0))).padStart(3, '0'); levelElement.textContent = String(Math.floor(score / 5) + 1).padStart(2, '0'); speedElement.textContent = `${Math.round(175 / getSpeed() * 10) / 10}x` }
function draw() { const theme = themes[currentTheme]; context.clearRect(0, 0, canvas.width, canvas.height); context.fillStyle = theme.cream; context.fillRect(0, 0, canvas.width, canvas.height); context.strokeStyle = theme.grid; context.lineWidth = 1; for (let index = 1; index < gridSize; index += 1) { context.beginPath(); context.moveTo(index * tileSize, 0); context.lineTo(index * tileSize, canvas.height); context.stroke(); context.beginPath(); context.moveTo(0, index * tileSize); context.lineTo(canvas.width, index * tileSize); context.stroke() }; drawFood(); snake.forEach((segment, index) => drawSnakeSegment(segment, index)) }
function roundedRect(x, y, width, height, radius) { context.beginPath(); context.roundRect(x, y, width, height, radius); context.fill() }
function drawFood() { const theme = themes[currentTheme]; const x = food.x * tileSize + tileSize / 2; const y = food.y * tileSize + tileSize / 2; context.fillStyle = theme.food; context.beginPath(); context.arc(x, y, tileSize * 0.28, 0, Math.PI * 2); context.fill(); context.fillStyle = theme.leaf; context.beginPath(); context.ellipse(x + 7, y - 12, 7, 4, -0.5, 0, Math.PI * 2); context.fill(); context.fillStyle = '#fff2ef'; context.beginPath(); context.arc(x - 5, y - 5, 3, 0, Math.PI * 2); context.fill() }
function drawSnakeSegment(segment, index) { const theme = themes[currentTheme]; const padding = 3; const x = segment.x * tileSize + padding; const y = segment.y * tileSize + padding; context.fillStyle = index === 0 ? theme.head : index % 2 ? theme.snake : theme.head; roundedRect(x, y, tileSize - padding * 2, tileSize - padding * 2, 9); if (index === 0) { const eyeX = direction.x < 0 ? x + 9 : direction.x > 0 ? x + tileSize - 9 : x + 10; const eyeY = direction.y < 0 ? y + 9 : direction.y > 0 ? y + tileSize - 9 : y + 10; context.fillStyle = '#40535b'; context.beginPath(); context.arc(eyeX, eyeY, 2.3, 0, Math.PI * 2); context.fill(); context.beginPath(); context.arc(eyeX + (direction.x === 0 ? 8 : 0), eyeY + (direction.y === 0 ? 8 : 0), 2.3, 0, Math.PI * 2); context.fill() } }
function tick() { direction = nextDirection; const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y }; const hitWall = head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize; const hitSelf = snake.some((segment) => segment.x === head.x && segment.y === head.y); if (hitWall || hitSelf) return endGame(); snake.unshift(head); if (head.x === food.x && head.y === food.y) { score += 1; if (soundOn) beep(); food = placeFood(); updateStats(); clearInterval(timer); timer = setInterval(tick, getSpeed()) } else snake.pop(); draw() }
function startGame() { clearInterval(timer); resetGame(); running = true; paused = false; message.classList.add('hidden'); statusElement.textContent = 'กำลังเล่น'; startButton.innerHTML = '↻ เล่นใหม่'; pauseButton.disabled = false; pauseButton.innerHTML = '<span>Ⅱ</span> พักเกม'; timer = setInterval(tick, getSpeed()) }
function togglePause() { if (!running) return; paused = !paused; if (paused) { clearInterval(timer); messageTitle.textContent = 'พักแป๊บนึงนะ'; messageText.textContent = 'กดปุ่มพักเกมอีกครั้งเพื่อไปต่อ'; message.classList.remove('hidden'); statusElement.textContent = 'พักอยู่'; pauseButton.innerHTML = '<span>▶</span> เล่นต่อ' } else { message.classList.add('hidden'); statusElement.textContent = 'กำลังเล่น'; pauseButton.innerHTML = '<span>Ⅱ</span> พักเกม'; timer = setInterval(tick, Math.max(90, 175 - Math.floor(score / 5) * 12)) } }
function endGame() { clearInterval(timer); running = false; const best = Number(localStorage.getItem(bestKey) || 0); if (score > best) localStorage.setItem(bestKey, score); updateStats(); messageTitle.textContent = 'อุ๊ย ชนแล้ว!'; messageText.textContent = `น้องงูเก็บขนมได้ ${score} ชิ้น ลองใหม่อีกครั้งไหม`; message.classList.remove('hidden'); statusElement.textContent = 'จบเกม'; pauseButton.disabled = true; startButton.innerHTML = '↻ เล่นใหม่' }
function changeDirection(next) { if (next.x + direction.x === 0 && next.y + direction.y === 0) return; nextDirection = next; if (!running) startGame() }
function applyTheme(themeName) { currentTheme = themeName; const theme = themes[themeName]; document.documentElement.style.setProperty('--cream', theme.cream); document.documentElement.style.setProperty('--paper', theme.paper); document.documentElement.style.setProperty('--line', theme.line); document.documentElement.style.setProperty('--coral', theme.accent); localStorage.setItem('snuggle-snake-theme', themeName); document.querySelectorAll('.swatch').forEach((swatch) => swatch.classList.toggle('selected', swatch.dataset.theme === themeName)); draw() }
function beep() { const audio = new AudioContext(); const oscillator = audio.createOscillator(); const gain = audio.createGain(); oscillator.frequency.value = 520; gain.gain.value = 0.035; oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + 0.06) }
document.addEventListener('keydown', (event) => { const keys = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } }; if (keys[event.key]) { event.preventDefault(); changeDirection(keys[event.key]) }; if (event.key === ' ') togglePause() })
document.querySelectorAll('[data-direction]').forEach((button) => button.addEventListener('click', () => changeDirection({ up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[button.dataset.direction])))
startButton.addEventListener('click', startGame); pauseButton.addEventListener('click', togglePause); document.querySelector('#soundButton').addEventListener('click', (event) => { soundOn = !soundOn; event.currentTarget.textContent = soundOn ? '♪' : '×'; event.currentTarget.classList.toggle('muted', !soundOn) }); document.querySelectorAll('.swatch').forEach((swatch) => swatch.addEventListener('click', () => applyTheme(swatch.dataset.theme))); applyTheme(currentTheme); resetGame()
