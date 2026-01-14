// ====== Advanced RPS Game Script ======
const choices = ["rock","paper","scissors"];

// UI refs
const choiceButtons = document.querySelectorAll(".choice");
const resultText = document.getElementById("resultText");
const resultSub = document.getElementById("resultSub");
const playerScoreEl = document.getElementById("playerScore");
const opponentScoreEl = document.getElementById("opponentScore");
const historyList = document.getElementById("historyList");
const startBtn = document.getElementById("startBtn");
const resetMatchBtn = document.getElementById("resetMatch");
const clearHistoryBtn = document.getElementById("clearHistory");
const exportStatsBtn = document.getElementById("exportStats");
const lengthSelect = document.getElementById("lengthSelect");
const modeRadios = document.querySelectorAll('input[name="mode"]');
const soundToggle = document.getElementById("soundToggle");
const animationsToggle = document.getElementById("animationsToggle");
const themeToggle = document.getElementById("themeToggle");
const openSettings = document.getElementById("openSettings");
const settingsDialog = document.getElementById("settingsDialog");
const winningMode = document.getElementById("winningMode");
const nValue = document.getElementById("nValue");
const saveSettings = document.getElementById("saveSettings");
const closeSettings = document.getElementById("closeSettings");
const progressText = document.getElementById("progressText");
const opponentLabel = document.getElementById("opponentLabel");
const toggleTurnBtn = document.getElementById("toggleTurn");
const yearEl = document.getElementById("year");

// State
let playerScore = 0, opponentScore = 0;
let currentMode = "pvc"; // pvc / pvp
let gameTarget = 5; // dynamic based on settings
let winningType = "best"; // "best" or "first"
let matchActive = false;
let stats = loadStats();
let playerTurn = 1; // for local pvp
let gameHistory = stats.history || [];

// set year
yearEl.textContent = new Date().getFullYear();

// setup UI initial
playerScoreEl.textContent = playerScore;
opponentScoreEl.textContent = opponentScore;
renderHistory();
loadSettingsToUI();

// --- Helpers ---
function computerPlay(){
  return choices[Math.floor(Math.random()*choices.length)];
}

function decideWinner(p, c){
  if(p === c) return "tie";
  if((p==="rock"&&c==="scissors") || (p==="paper"&&c==="rock") || (p==="scissors"&&c==="paper")){
    return "player";
  }
  return "opponent";
}

function playRound(playerSelection, isAutoComputer=false){
  // if pvp and not both selections yet, handle differently
  if(currentMode === "pvp"){
    // in local PVP, we accept turn-based single selection and wait for second player
    if(!isAutoComputer){
      if(playerTurn === 1){
        resultText.textContent = `Player 1 picked ${playerSelection.toUpperCase()}. Player 2's turn.`;
        resultSub.textContent = 'Player 2 pick now';
        choiceButtons.forEach(btn => btn.classList.remove('active'));
        const btn = document.querySelector(`.choice[data-choice="${playerSelection}"]`);
        btn && btn.classList.add('active');
        playerTurn = 2;
        toggleTurnBtn.classList.remove('hidden');
        return;
      } else {
        // get player1 choice from active button
        const active = document.querySelector('.choice.active');
        if(!active){
          resultText.textContent = 'Player 1 selection missing — restart turn.';
          playerTurn = 1;
          toggleTurnBtn.classList.add('hidden');
          return;
        }
        const p1Selection = active.dataset.choice;
        const p2Selection = playerSelection;
        const winner = decideWinner(p1Selection, p2Selection);
        if(winner === "player"){
          // player1 wins
          playerScore++;
        } else if(winner === "opponent"){
          opponentScore++;
        }
        recordRound(p1Selection, p2Selection, winner);
        endRoundUI(p1Selection, p2Selection, winner);
        playerTurn = 1;
        toggleTurnBtn.classList.add('hidden');
        document.querySelectorAll('.choice').forEach(b => b.classList.remove('active'));
        checkGameOver();
        return;
      }
    }
  }

  // Player vs Computer flow:
  const computerSelection = isAutoComputer ? playerSelection : computerPlay();
  const playerSel = isAutoComputer ? computerSelection : playerSelection; // guard (not used normally)
  const winner = decideWinner(playerSelection, computerSelection);

  if(winner === "player") playerScore++;
  else if(winner === "opponent") opponentScore++;

  recordRound(playerSelection, computerSelection, winner);
  endRoundUI(playerSelection, computerSelection, winner);
  checkGameOver();
}

function endRoundUI(pSel, cSel, winner){
  // message
  if(winner === "tie"){
    resultText.textContent = `It's a tie — both chose ${pSel.toUpperCase()}.`;
    resultSub.textContent = `Try again!`;
    playSound('tie');
  } else if(winner === "player"){
    resultText.textContent = `You win — ${pSel.toUpperCase()} beats ${cSel.toUpperCase()}!`;
    resultSub.textContent = `Nice!`;
    playSound('win');
  } else {
    resultText.textContent = `You lose — ${cSel.toUpperCase()} beats ${pSel.toUpperCase()}.`;
    resultSub.textContent = `Better luck next time.`;
    playSound('lose');
  }

  playerScoreEl.textContent = playerScore;
  opponentScoreEl.textContent = opponentScore;
  progressText.textContent = generateProgressText();
  renderHistory();
  if(animationsToggle.checked){
    animateChoice(pSel);
    animateChoice(cSel, true);
  }
}

// small visual animation
function animateChoice(choice, remote=false){
  const el = document.querySelector(`.choice[data-choice="${choice}"]`);
  if(!el) return;
  el.classList.add('animate');
  setTimeout(()=> el.classList.remove('animate'), 450);
}

// Recording history / stats
function recordRound(playerSel, opponentSel, winner){
  const entry = {
    ts: Date.now(),
    playerSel,
    opponentSel,
    winner
  };
  gameHistory.unshift(entry);
  if(gameHistory.length > 100) gameHistory.pop();
  stats.history = gameHistory;
  stats.totalPlayed = (stats.totalPlayed || 0) + 1;
  if(winner === "player") stats.wins = (stats.wins || 0) + 1;
  if(winner === "opponent") stats.losses = (stats.losses || 0) + 1;
  if(winner === "tie") stats.ties = (stats.ties || 0) + 1;
  saveStats();
}

function renderHistory(){
  historyList.innerHTML = "";
  if(gameHistory.length === 0){
    historyList.innerHTML = "<li class='small muted'>No matches yet</li>";
    return;
  }
  gameHistory.slice(0, 20).forEach(h=>{
    const li = document.createElement('li');
    const date = new Date(h.ts).toLocaleString();
    const text = `${h.playerSel.toUpperCase()} vs ${h.opponentSel.toUpperCase()} — ${h.winner.toUpperCase()}`;
    li.innerHTML = `<span>${text}</span><span class="muted small">${date}</span>`;
    historyList.appendChild(li);
  });
}

// Game over checks and reset
function checkGameOver(){
  if(!matchActive) return;
  if(winningType === "first"){
    if(playerScore >= gameTarget){
      finishMatch('player');
      return;
    }
    if(opponentScore >= gameTarget){
      finishMatch('opponent');
      return;
    }
  } else { // best of
    const totalNeeded = Math.ceil(gameTarget/2);
    if(playerScore >= totalNeeded){
      finishMatch('player'); return;
    }
    if(opponentScore >= totalNeeded){
      finishMatch('opponent'); return;
    }
  }
}

function finishMatch(winner){
  matchActive = false;
  if(winner === 'player'){
    resultText.textContent = 'Match Over — You won the match! 🎉';
    playSound('celebrate');
  } else {
    resultText.textContent = 'Match Over — Opponent won the match.';
    playSound('sad');
  }
  // Save summary to stats
  stats.matches = stats.matches || [];
  stats.matches.unshift({
    ts: Date.now(),
    winner,
    score: {player: playerScore, opponent: opponentScore},
    mode: currentMode
  });
  if(stats.matches.length > 200) stats.matches.pop();
  saveStats();
}

// Save / Load stats to localStorage
function loadStats(){
  try {
    const raw = localStorage.getItem('rps_stats');
    return raw ? JSON.parse(raw) : { history: [], matches: [], totalPlayed:0, wins:0, losses:0, ties:0 };
  } catch(e){ return { history: [], matches: [], totalPlayed:0, wins:0, losses:0, ties:0 } }
}
function saveStats(){
  localStorage.setItem('rps_stats', JSON.stringify(stats));
}

// Settings storage
function loadSettingsToUI(){
  const s = localStorage.getItem('rps_settings');
  if(s){
    try{
      const obj = JSON.parse(s);
      themeToggle.checked = obj.theme === 'dark';
      if(themeToggle.checked) document.body.classList.add('dark');
      soundToggle.checked = obj.sounds !== false;
      animationsToggle.checked = obj.animations !== false;
      const m = obj.mode || 'pvc';
      document.querySelectorAll('input[name="mode"]').forEach(r => r.checked = r.value===m);
      currentMode = m;
      lengthSelect.value = obj.length || '5';
      winningMode.value = obj.winningType || 'best';
      nValue.value = obj.nValue || 5;
      gameTarget = Number(lengthSelect.value || 5);
      updateOpponentLabel();
      progressText.textContent = generateProgressText();
    }catch(e){}
  } else {
    // defaults
    gameTarget = Number(lengthSelect.value);
    updateOpponentLabel();
    progressText.textContent = generateProgressText();
  }
}

function saveSettingsFromUI(){
  const obj = {
    theme: themeToggle.checked ? 'dark' : 'light',
    sounds: soundToggle.checked,
    animations: animationsToggle.checked,
    mode: document.querySelector('input[name="mode"]:checked').value,
    length: lengthSelect.value,
    winningType: winningMode.value,
    nValue: Number(nValue.value)
  };
  localStorage.setItem('rps_settings', JSON.stringify(obj));
}

// UI events
choiceButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    if(!matchActive){
      resultText.textContent = 'Start a match first.';
      return;
    }
    const c = btn.dataset.choice;
    if(currentMode === "pvc"){
      playRound(c);
    } else {
      // pvp
      playRound(c);
    }
  });
});

// Keyboard support
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if(key === 'r') triggerChoice('rock');
  if(key === 'p') triggerChoice('paper');
  if(key === 's') triggerChoice('scissors');
});

function triggerChoice(choice){
  const el = document.querySelector(`.choice[data-choice="${choice}"]`);
  if(el) el.click();
}

// start/reset
startBtn.addEventListener('click', () => {
  matchActive = true;
  playerScore = 0; opponentScore = 0;
  playerScoreEl.textContent = playerScore;
  opponentScoreEl.textContent = opponentScore;
  currentMode = document.querySelector('input[name="mode"]:checked').value;
  gameTarget = Number(lengthSelect.value);
  resultText.textContent = `Match started — ${currentMode === 'pvc' ? 'Player vs Computer' : 'Player vs Player (local)'} • ${generateProgressText()}`;
  progressText.textContent = generateProgressText();
  updateOpponentLabel();
  saveSettingsFromUI();
});

resetMatchBtn.addEventListener('click', () => {
  matchActive = false;
  playerScore = 0; opponentScore = 0;
  playerScoreEl.textContent = 0;
  opponentScoreEl.textContent = 0;
  resultText.textContent = 'Match reset. Click Start Match to play again.';
  saveSettingsFromUI();
});

// history and export
clearHistoryBtn.addEventListener('click', () => {
  if(!confirm('Clear match history?')) return;
  stats.history = [];
  gameHistory = [];
  saveStats();
  renderHistory();
});

exportStatsBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(stats, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'rps_stats.json';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
});

// settings dialog
openSettings.addEventListener('click', () => settingsDialog.showModal());
closeSettings.addEventListener('click', () => settingsDialog.close());
saveSettings.addEventListener('click', () => {
  winningType = winningMode.value;
  gameTarget = Number(nValue.value);
  settingsDialog.close();
  progressText.textContent = generateProgressText();
  saveSettingsFromUI();
});

// mode change & UI adjustments
modeRadios.forEach(r => r.addEventListener('change', (e) => {
  currentMode = e.target.value;
  updateOpponentLabel();
}));

function updateOpponentLabel(){
  opponentLabel.textContent = currentMode === 'pvc' ? 'Computer' : 'Player 2';
}

// toggles
themeToggle.addEventListener('change', () => {
  document.body.classList.toggle('dark', themeToggle.checked);
  saveSettingsFromUI();
});

soundToggle.addEventListener('change', saveSettingsFromUI);
animationsToggle.addEventListener('change', saveSettingsFromUI);

toggleTurnBtn.addEventListener('click', () => {
  playerTurn = 2; resultText.textContent = 'Player 2, make your move.';
});

// progress text generation
function generateProgressText(){
  if(winningType === 'first') return `First to ${gameTarget} wins`;
  return `Best of ${gameTarget}`;
}

// simple WebAudio-based sound effects
let audioCtx = null;
function ensureAudio(){
  if(audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
function playTone(freq, duration=0.09, type='sine'){
  if(!soundToggle.checked) return;
  ensureAudio();
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  g.connect(audioCtx.destination);
  g.gain.value = 0.0001;
  const now = audioCtx.currentTime;
  g.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
  o.start(now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  o.stop(now + duration + 0.02);
}
function playSound(name){
  if(!soundToggle.checked) return;
  switch(name){
    case 'win': playTone(880, 0.12, 'sine'); playTone(1320,0.08,'sine'); break;
    case 'lose': playTone(220,0.12,'sawtooth'); break;
    case 'tie': playTone(440,0.06,'triangle'); playTone(440,0.06,'triangle'); break;
    case 'celebrate': playTone(660,0.12); setTimeout(()=>playTone(880,0.12),100); break;
    case 'sad': playTone(160,0.25,'sine'); break;
    default: playTone(330,0.06); break;
  }
}

// storage helpers
function exportStatsJSON(){
  return JSON.stringify(stats);
}

// misc UI tweaks
lengthSelect.addEventListener('change', () => {
  gameTarget = Number(lengthSelect.value);
  progressText.textContent = generateProgressText();
  saveSettingsFromUI();
});
document.querySelectorAll('input[name="mode"]').forEach(r=> r.addEventListener('change', ()=>{
  currentMode = document.querySelector('input[name="mode"]:checked').value;
  updateOpponentLabel();
  saveSettingsFromUI();
}));

// initialize UI strings
progressText.textContent = generateProgressText();
updateOpponentLabel();

// load any saved theme preference
if(themeToggle.checked) document.body.classList.add('dark');
// ====== End of Advanced RPS Game Script ======

function myfun() {
  console.log("This is a placeholder function.");
}