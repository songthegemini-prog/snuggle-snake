import './style.css'

document.querySelector('#app').innerHTML = `
  <main class="game-shell">
    <header class="topbar"><div class="brand-lockup"><span class="brand-mark">✦</span><span>snuggle snake</span></div><div class="top-actions"><span class="tiny-note">โหมดพักใจ</span><button class="icon-button muted" id="soundButton" type="button" aria-label="เปิดเสียง" title="เปิดเสียง">×</button></div></header>
    <section class="intro"><div><p class="eyebrow">เกมงูจิบิแสนละมุน</p><h1>เก็บขนมให้ครบ<br><em>แล้วโตไปด้วยกัน</em></h1></div><div class="mascot" aria-hidden="true">૮ ˶ᵔ ᵕ ᵔ˶ ა</div></section>
    <section class="play-layout">
      <aside class="score-panel"><div class="panel-label">คะแนนของฉัน</div><div class="score-value" id="score">000</div><div class="stat-row"><span>สถิติสูงสุด</span><strong id="best">000</strong></div><div class="stat-row"><span>เลเวล</span><strong id="level">01</strong></div><div class="stat-row"><span>ความเร็ว</span><strong id="speed">ชิล ๆ</strong></div><div class="divider"></div><div class="food-guide"><div class="guide-title">ขนมของวันนี้</div><div>🍒 เชอร์รี่ <b>+1</b></div><div>🍓 สตรอว์เบอร์รี่ <b>+3</b></div><div>💎 คริสตัล <b>+5</b></div></div><p class="tip"><span>✿</span> ของหายากจะอยู่หลังสิ่งกีดขวางนะ</p></aside>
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
let obstacles = []
let direction = { x: 1, y: 0 }
let nextDirection = { ...direction }
let score = 0
let running = false
let paused = false
let timer
let soundOn = false
let audioContext
let lofiTimer
let lofiStep = 0
let lofiAudio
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
const soundButton = document.querySelector('#soundButton')
const themes = {
  mint: { cream: '#fff8ed', paper: '#fffdf8', line: '#efe2d2', grid: '#f6e9d9', snake: '#a9d4c8', head: '#8ebec3', food: '#f28d9b', leaf: '#84b987', accent: '#ef8f9a' },
  lilac: { cream: '#f9f4ff', paper: '#fffaff', line: '#e9ddf1', grid: '#eee3f3', snake: '#cdb9df', head: '#a892c5', food: '#f19cb8', leaf: '#94bdad', accent: '#b58fd0' },
  peach: { cream: '#fff5eb', paper: '#fffdf8', line: '#f3ded0', grid: '#f8e6d8', snake: '#efb894', head: '#df987d', food: '#f58fa0', leaf: '#9abb8f', accent: '#e9987f' },
}
let currentTheme = localStorage.getItem('snuggle-snake-theme') || 'mint'

const foodTypes = [{ type: 'cherry', points: 1, emoji: '🍒' }, { type: 'berry', points: 3, emoji: '🍓' }, { type: 'crystal', points: 5, emoji: '💎' }]
function resetGame() { snake = [{ x: 7, y: 9 }, { x: 6, y: 9 }, { x: 5, y: 9 }]; direction = { x: 1, y: 0 }; nextDirection = { ...direction }; score = 0; obstacles = createObstacles(); food = placeFood(); updateStats(); draw() }
function isOccupied(position) { return snake.some((segment) => segment.x === position.x && segment.y === position.y) || obstacles.some((obstacle) => obstacle.x === position.x && obstacle.y === position.y) }
function placeFood() { let next; do { next = { ...foodTypes[Math.floor(Math.random() * foodTypes.length)], x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize) } } while (isOccupied(next)); return next }
function createObstacles() { const created = []; const count = Math.min(3 + Math.floor(score / 10), 7); for (let index = 0; index < count; index += 1) { let obstacle; do obstacle = { x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize) }; while (snake.some((segment) => segment.x === obstacle.x && segment.y === obstacle.y) || created.some((item) => item.x === obstacle.x && item.y === obstacle.y) || (obstacle.x > 3 && obstacle.x < 10 && obstacle.y > 6 && obstacle.y < 12)); created.push(obstacle) } return created }
function getSpeed() { return Math.max(75, 175 - Math.floor(score / 5) * 14) }
function updateStats() { scoreElement.textContent = String(score).padStart(3, '0'); bestElement.textContent = String(Math.max(score, Number(localStorage.getItem(bestKey) || 0))).padStart(3, '0'); levelElement.textContent = String(Math.floor(score / 5) + 1).padStart(2, '0'); speedElement.textContent = `${Math.round(175 / getSpeed() * 10) / 10}x` }
function draw() { const theme = themes[currentTheme]; context.clearRect(0, 0, canvas.width, canvas.height); context.fillStyle = theme.cream; context.fillRect(0, 0, canvas.width, canvas.height); context.strokeStyle = theme.grid; context.lineWidth = 1; for (let index = 1; index < gridSize; index += 1) { context.beginPath(); context.moveTo(index * tileSize, 0); context.lineTo(index * tileSize, canvas.height); context.stroke(); context.beginPath(); context.moveTo(0, index * tileSize); context.lineTo(canvas.width, index * tileSize); context.stroke() }; drawObstacles(); drawFood(); snake.forEach((segment, index) => drawSnakeSegment(segment, index)) }
function drawObstacles() { obstacles.forEach((obstacle) => { const x = obstacle.x * tileSize + 4; const y = obstacle.y * tileSize + 4; context.fillStyle = '#e7c9b4'; roundedRect(x, y, tileSize - 8, tileSize - 8, 5); context.fillStyle = '#c79f88'; context.beginPath(); context.arc(x + 8, y + 8, 2, 0, Math.PI * 2); context.arc(x + 14, y + 14, 2, 0, Math.PI * 2); context.fill() }) }
function roundedRect(x, y, width, height, radius) { context.beginPath(); context.roundRect(x, y, width, height, radius); context.fill() }
function drawFood() { const theme = themes[currentTheme]; const x = food.x * tileSize + tileSize / 2; const y = food.y * tileSize + tileSize / 2; context.font = `${tileSize * 0.62}px serif`; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(food.emoji, x, y + 1); context.textAlign = 'start'; context.textBaseline = 'alphabetic' }
function drawSnakeSegment(segment, index) { const theme = themes[currentTheme]; const padding = 3; const x = segment.x * tileSize + padding; const y = segment.y * tileSize + padding; context.fillStyle = index === 0 ? theme.head : index % 2 ? theme.snake : theme.head; roundedRect(x, y, tileSize - padding * 2, tileSize - padding * 2, 9); if (index === 0) { const eyeX = direction.x < 0 ? x + 9 : direction.x > 0 ? x + tileSize - 9 : x + 10; const eyeY = direction.y < 0 ? y + 9 : direction.y > 0 ? y + tileSize - 9 : y + 10; context.fillStyle = '#40535b'; context.beginPath(); context.arc(eyeX, eyeY, 2.3, 0, Math.PI * 2); context.fill(); context.beginPath(); context.arc(eyeX + (direction.x === 0 ? 8 : 0), eyeY + (direction.y === 0 ? 8 : 0), 2.3, 0, Math.PI * 2); context.fill() } }
function tick() { direction = nextDirection; const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y }; const hitWall = head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize; const hitSelf = snake.some((segment) => segment.x === head.x && segment.y === head.y); const hitObstacle = obstacles.some((obstacle) => obstacle.x === head.x && obstacle.y === head.y); if (hitWall || hitSelf || hitObstacle) return endGame(); snake.unshift(head); if (head.x === food.x && head.y === food.y) { score += food.points; if (soundOn) beep(); food = placeFood(); updateStats(); clearInterval(timer); timer = setInterval(tick, getSpeed()) } else snake.pop(); draw() }
function startGame() { clearInterval(timer); resetGame(); running = true; paused = false; startLofi(); message.classList.add('hidden'); statusElement.textContent = 'กำลังเล่น'; startButton.innerHTML = '↻ เล่นใหม่'; pauseButton.disabled = false; pauseButton.innerHTML = '<span>Ⅱ</span> พักเกม'; timer = setInterval(tick, getSpeed()) }
function togglePause() { if (!running) return; paused = !paused; if (paused) { clearInterval(timer); stopLofi(); messageTitle.textContent = 'พักแป๊บนึงนะ'; messageText.textContent = 'กดปุ่มพักเกมอีกครั้งเพื่อไปต่อ'; message.classList.remove('hidden'); statusElement.textContent = 'พักอยู่'; pauseButton.innerHTML = '<span>▶</span> เล่นต่อ' } else { message.classList.add('hidden'); statusElement.textContent = 'กำลังเล่น'; pauseButton.innerHTML = '<span>Ⅱ</span> พักเกม'; startLofi(); timer = setInterval(tick, getSpeed()) } }
function endGame() { clearInterval(timer); running = false; stopLofi(); const best = Number(localStorage.getItem(bestKey) || 0); if (score > best) localStorage.setItem(bestKey, score); updateStats(); messageTitle.textContent = 'อุ๊ย ชนแล้ว!'; messageText.textContent = `น้องงูเก็บขนมได้ ${score} ชิ้น ลองใหม่อีกครั้งไหม`; message.classList.remove('hidden'); statusElement.textContent = 'จบเกม'; pauseButton.disabled = true; startButton.innerHTML = '↻ เล่นใหม่' }
function changeDirection(next) { if (next.x + direction.x === 0 && next.y + direction.y === 0) return; nextDirection = next; if (!running) startGame() }
function applyTheme(themeName) { currentTheme = themeName; const theme = themes[themeName]; document.documentElement.style.setProperty('--cream', theme.cream); document.documentElement.style.setProperty('--paper', theme.paper); document.documentElement.style.setProperty('--line', theme.line); document.documentElement.style.setProperty('--coral', theme.accent); localStorage.setItem('snuggle-snake-theme', themeName); document.querySelectorAll('.swatch').forEach((swatch) => swatch.classList.toggle('selected', swatch.dataset.theme === themeName)); draw() }
function getAudioContext() { if (!audioContext) { const AudioContextClass = window.AudioContext || window.webkitAudioContext; if (!AudioContextClass) return undefined; try { audioContext = new AudioContextClass() } catch { return undefined } } return audioContext }
function playTone(frequency, duration, volume, type = 'sine') { const audio = getAudioContext(); if (!audio) return; const oscillator = audio.createOscillator(); const gain = audio.createGain(); const now = audio.currentTime; oscillator.type = type; oscillator.frequency.value = frequency; gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(volume, now + 0.025); gain.gain.exponentialRampToValueAtTime(0.0001, now + duration); oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(now); oscillator.stop(now + duration + 0.03) }
function beep() { playTone(520, 0.08, 0.035, 'triangle') }
async function playSoundTest() { const audio = getAudioContext(); if (!audio) { soundButton.title = 'เบราว์เซอร์นี้ไม่รองรับเสียงเกม'; return }; try { await audio.resume(); if (soundOn) playTone(660, 0.22, 0.18, 'triangle') } catch { soundButton.title = 'โปรดอนุญาตเสียงจากเว็บไซต์นี้' } }
function playLofiStep() { if (!soundOn) return; const chords = [[196, 233, 294], [174, 220, 262], [220, 262, 330], [196, 247, 294]]; const chord = chords[lofiStep % chords.length]; chord.forEach((frequency, index) => playTone(frequency, 1.7, index === 0 ? 0.042 : 0.027)); if (lofiStep % 2 === 0) playTone(chord[0] / 2, 0.45, 0.032, 'triangle'); lofiStep += 1 }
function createLofiAudio() { const sampleRate = 22050; const seconds = 7.2; const samples = sampleRate * seconds; const buffer = new ArrayBuffer(44 + samples * 2); const view = new DataView(buffer); const writeText = (offset, text) => [...text].forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0))); writeText(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true); writeText(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); writeText(36, 'data'); view.setUint32(40, samples * 2, true); const chords = [[196, 233, 294], [174, 220, 262], [220, 262, 330], [196, 247, 294]]; for (let index = 0; index < samples; index += 1) { const time = index / sampleRate; const chord = chords[Math.floor(time / 1.8) % chords.length]; const envelope = Math.min(1, time * 8, (seconds - time) * 8); const tone = chord.reduce((sum, frequency) => sum + Math.sin(time * Math.PI * 2 * frequency) * 0.14, 0) + Math.sin(time * Math.PI * chord[0]) * 0.12; view.setInt16(44 + index * 2, Math.max(-1, Math.min(1, tone * envelope)) * 32767, true) } return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' })) }
function startLofi() { if (!soundOn) return; stopLofi(); if (!lofiAudio) { lofiAudio = new Audio(createLofiAudio()); lofiAudio.loop = true; lofiAudio.volume = 1 } lofiAudio.currentTime = 0; lofiAudio.play().catch(() => {}) }
function stopLofi() { if (lofiAudio) { lofiAudio.pause(); lofiAudio.currentTime = 0 } }
document.addEventListener('keydown', (event) => { const keys = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } }; if (keys[event.key]) { event.preventDefault(); changeDirection(keys[event.key]) }; if (event.key === ' ') togglePause() })
document.querySelectorAll('[data-direction]').forEach((button) => button.addEventListener('click', () => changeDirection({ up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[button.dataset.direction])))
startButton.addEventListener('click', startGame); pauseButton.addEventListener('click', togglePause); soundButton.addEventListener('click', (event) => { soundOn = !soundOn; event.currentTarget.textContent = soundOn ? '♪' : '×'; event.currentTarget.title = soundOn ? 'ปิดเสียง' : 'เปิดเสียง'; event.currentTarget.setAttribute('aria-label', soundOn ? 'ปิดเสียง' : 'เปิดเสียง'); event.currentTarget.classList.toggle('muted', !soundOn); if (soundOn) { startLofi(); playSoundTest() } else stopLofi() }); document.querySelectorAll('.swatch').forEach((swatch) => swatch.addEventListener('click', () => applyTheme(swatch.dataset.theme))); applyTheme(currentTheme); resetGame()
