// State Management
let redScore = 0;
let blueScore = 0;
let redKfs = 0;
let blueKfs = 0;
let timeLeft = 60; // 20 seconds initial
let timerInterval = null;
let currentPhase = 'setup'; // 'setup' or 'match'
let gridState = Array(3).fill(null).map(() => Array(3).fill(null)); // 'red', 'blue', or null

// DOM Elements
const timerDisplay = document.getElementById('timer');
const phaseDisplay = document.getElementById('timer-phase');
const redScoreDisplay = document.getElementById('red-score');
const blueScoreDisplay = document.getElementById('blue-score');
const redKfsDisplay = document.getElementById('red-kfs-val');
const blueKfsDisplay = document.getElementById('blue-kfs-val');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const cells = document.querySelectorAll('.cell');
const winAnnouncement = document.getElementById('win-announcement');

// Sound Engine using Web Audio API
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, duration, type = 'sine', volume = 0.1) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
}

const sounds = {
    start: () => playTone(880, 0.4, 'square', 0.5),
    tick: () => playTone(1200, 0.2, 'square', 0.8), // High, sharp beep for final 10s
    buzzer: () => {
        // Multi-layered heavy buzzer
        playTone(120, 2.0, 'sawtooth', 1.0);
        playTone(150, 2.0, 'sawtooth', 0.8);
        playTone(80, 2.0, 'sawtooth', 0.5);
    },
    win: () => {
        playTone(523.25, 0.3, 'square', 0.5);
        setTimeout(() => playTone(659.25, 0.3, 'square', 0.5), 200);
        setTimeout(() => playTone(783.99, 0.6, 'square', 0.7), 400);
    },
    click: () => playTone(1500, 0.05, 'sine', 0.2)
};

function playSound(type) {
    if (sounds[type]) sounds[type]();
}

// Timer Logic
function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    if (timeLeft <= 10) {
        timerDisplay.style.color = 'var(--red-primary)';
    } else if (currentPhase === 'setup') {
        timerDisplay.style.color = 'var(--accent)';
    } else {
        timerDisplay.style.color = '#fff';
    }
}

function startTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
        startBtn.textContent = 'RESUME';
        startBtn.className = 'btn btn-primary';
    } else {
        timerInterval = setInterval(() => {
            timeLeft--;
            updateTimerDisplay();
            
            // Audio alert for final 10 seconds
            if (timeLeft <= 10 && timeLeft > 0) {
                playSound('tick');
            }

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                playSound('buzzer');
                
                if (currentPhase === 'setup') {
                    const proceed = confirm('SET-UP ENDED. START MATCH (3:00)?');
                    if (proceed) {
                        currentPhase = 'match';
                        timeLeft = 180;
                        phaseDisplay.textContent = 'MATCH TIME';
                        phaseDisplay.style.color = '#13b113ff';
                        updateTimerDisplay();
                        startTimer();
                    } else {
                        resetTimer();
                    }
                } else {
                    alert('MATCH ENDED!');
                    startBtn.textContent = 'START';
                    startBtn.className = 'btn btn-primary';
                }
            }
        }, 1000);
        startBtn.textContent = 'PAUSE';
        startBtn.className = 'btn btn-secondary';
        playSound('start');
    }
}

function resetTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    currentPhase = 'setup';
    timeLeft = 60;
    phaseDisplay.textContent = 'SET-UP TIME';
    phaseDisplay.style.color = 'var(--accent)';
    updateTimerDisplay();
    startBtn.textContent = 'START';
    startBtn.className = 'btn btn-primary';
}

// Score Logic
function changeScore(team, delta) {
    const display = team === 'red' ? redScoreDisplay : blueScoreDisplay;
    const history = document.getElementById(`${team}-history`);
    
    if (team === 'red') {
        redScore = Math.max(0, redScore + delta);
        redScoreDisplay.textContent = redScore.toString().padStart(3, '0');
    } else {
        blueScore = Math.max(0, blueScore + delta);
        blueScoreDisplay.textContent = blueScore.toString().padStart(3, '0');
    }
    
    // Log history
    const entry = document.createElement('div');
    entry.className = 'history-item';
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    entry.textContent = `[${time}] Score ${delta > 0 ? '+' : ''}${delta} pts`;
    history.prepend(entry);
    
    // Animation bump
    display.classList.remove('bump');
    void display.offsetWidth; // Trigger reflow
    display.classList.add('bump');
    
    playSound('click');
}

function updateStat(stat, delta) {
    const team = stat.startsWith('red') ? 'red' : 'blue';
    const history = document.getElementById(`${team}-history`);
    
    if (stat === 'red-kfs') {
        redKfs = Math.max(0, redKfs + delta);
        redKfsDisplay.textContent = redKfs;
    } else if (stat === 'blue-kfs') {
        blueKfs = Math.max(0, blueKfs + delta);
        blueKfsDisplay.textContent = blueKfs;
    }

    // Log history
    const entry = document.createElement('div');
    entry.className = 'history-item';
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    entry.textContent = `[${time}] KFS ${delta > 0 ? '+' : ''}${delta}`;
    history.prepend(entry);
}

function setTeamName(team, name) {
    const nameElement = document.getElementById(`${team}-name`);
    nameElement.textContent = name;
    
    // Log history
    const history = document.getElementById(`${team}-history`);
    const entry = document.createElement('div');
    entry.className = 'history-item';
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    entry.textContent = `[${time}] Team set to ${name}`;
    history.prepend(entry);
    
    playSound('click');
}

// Tic-Tac-Toe Logic
cells.forEach(cell => {
    cell.addEventListener('click', () => {
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        
        // Cycle states: null -> red -> blue -> null
        if (!gridState[row][col]) {
            gridState[row][col] = 'red';
            cell.classList.add('red-active');
        } else if (gridState[row][col] === 'red') {
            gridState[row][col] = 'blue';
            cell.classList.remove('red-active');
            cell.classList.add('blue-active');
        } else {
            gridState[row][col] = null;
            cell.classList.remove('blue-active');
        }
        
        checkWin();
    });
});

function checkWin() {
    const combinations = [
        // Verticals
        [[0,0], [1,0], [2,0]],
        [[0,1], [1,1], [2,1]],
        [[0,2], [1,2], [2,2]],
        // Diagonals
        [[0,0], [1,1], [2,2]],
        [[0,2], [1,1], [2,0]]
    ];

    let redWin = false;
    let blueWin = false;

    for (let combo of combinations) {
        const [a, b, c] = combo;
        const valA = gridState[a[0]][a[1]];
        const valB = gridState[b[0]][b[1]];
        const valC = gridState[c[0]][c[1]];

        if (valA && valA === valB && valA === valC) {
            if (valA === 'red') redWin = true;
            if (valA === 'blue') blueWin = true;
        }
    }

    if (redWin || blueWin) {
        const winner = redWin ? 'RED' : 'BLUE';
        winAnnouncement.textContent = `KUNG FU MASTER: ${winner}!`;
        winAnnouncement.style.background = redWin ? 'var(--red-primary)' : 'var(--blue-primary)';
        winAnnouncement.classList.add('show');
        playSound('win');
        
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
            startBtn.textContent = 'START';
        }
    } else {
        winAnnouncement.classList.remove('show');
    }
}

function resetAll() {
    if (!confirm('Are you sure you want to reset EVERYTHING?')) return;
    
    redScore = 0;
    blueScore = 0;
    redKfs = 0;
    blueKfs = 0;
    redScoreDisplay.textContent = '000';
    blueScoreDisplay.textContent = '000';
    redKfsDisplay.textContent = '0';
    blueKfsDisplay.textContent = '0';
    
    resetTimer();
    
    gridState = Array(3).fill(null).map(() => Array(3).fill(null));
    cells.forEach(cell => {
        cell.classList.remove('red-active', 'blue-active');
    });
    winAnnouncement.classList.remove('show');
}

// Event Listeners
startBtn.addEventListener('click', startTimer);
resetBtn.addEventListener('click', resetAll);

// Robot LEDs toggle (click on indicator to manual toggle for demo)
document.querySelectorAll('.led-indicator').forEach(led => {
    led.addEventListener('click', () => {
        const team = led.id.includes('red') ? 'red' : 'blue';
        led.classList.toggle(`led-active-${team}`);
    });
});

// Initialize
updateTimerDisplay();
console.log('Robocon Scoreboard Initialized');
