// Populate Chakra Spokes dynamically
const chakraContainer = document.getElementById('chakra-spokes');
for (let i = 0; i < 12; i++) {
    const spoke = document.createElement('div');
    spoke.className = 'spoke';
    spoke.style.transform = `rotate(${i * 15}deg)`;
    chakraContainer.appendChild(spoke);
}

// State Variables
let hoistProgress = 0; 
let unfurlFactor = 0;
let windSpeed = 0.5; // Default: Calm
let anthemStarted = false;
let hasBurstTriggered = false;
let time = 0;

// DOM Elements
const enterBtn = document.getElementById('enter-btn');
const introScreen = document.getElementById('intro-screen');
const windSlider = document.getElementById('wind-slider');
const windVal = document.getElementById('wind-val');
const ropeHitbox = document.getElementById('rope-hitbox');
const dragHint = document.getElementById('drag-hint');
const skyTitle = document.getElementById('sky-title-container');
const lightFireworksBtn = document.getElementById('light-fireworks-btn');

// Audio
const audioEl = document.getElementById('bg-audio');
const playBtn = document.getElementById('play-pause');

playBtn.addEventListener('click', () => {
    if(audioEl.paused) { audioEl.play(); playBtn.innerText = "Pause"; }
    else { audioEl.pause(); playBtn.innerText = "Play Anthem"; }
});

windSlider.addEventListener('input', (e) => {
    windSpeed = parseFloat(e.target.value);
    if(windSpeed < 1.5) windVal.innerText = "Calm";
    else if(windSpeed < 3.5) windVal.innerText = "Medium";
    else windVal.innerText = "Strong";
});

// Manual Fireworks Trigger
lightFireworksBtn.addEventListener('click', () => {
    const numRockets = Math.floor(Math.random() * 3) + 4; // Launch 4 to 6 rockets
    for(let i = 0; i < numRockets; i++) {
        setTimeout(() => {
            const targetX = cw * 0.1 + Math.random() * (cw * 0.8);
            const targetY = ch * 0.05 + Math.random() * (ch * 0.3);
            rockets.push(new Rocket(targetX, targetY));
        }, i * 250);
    }
});

// Enter Button Click -> Fade intro & trigger launch fireworks
enterBtn.addEventListener('click', () => {
    introScreen.style.transform = 'scale(1.15)';
    introScreen.style.opacity = '0';
    setTimeout(() => {
        introScreen.remove();
        triggerIntroFireworks();
    }, 800);
});

// ================= FLAG CANVAS =================
const fCanvas = document.getElementById('flag-canvas');
const fCtx = fCanvas.getContext('2d', { alpha: true });
let cw, ch, flagW, flagH, poleX, poleY;

function resizeFlag() {
    cw = fCanvas.width = window.innerWidth;
    ch = fCanvas.height = window.innerHeight;
    
    flagW = Math.min(320, window.innerWidth * 0.45);
    flagH = flagW * (2/3);
    
    poleX = cw / 2 - (flagW / 2);
    if(poleX < 40) poleX = 40; 
    poleY = ch * 0.16;

    ropeHitbox.style.left = (poleX - 20) + 'px'; 
    ropeHitbox.style.top = poleY + 'px';
    ropeHitbox.style.height = (ch - poleY - 50) + 'px';
}
window.addEventListener('resize', resizeFlag);
resizeFlag();

const textureCanvas = document.createElement('canvas');
const tCtx = textureCanvas.getContext('2d');

function createFlagTexture() {
    textureCanvas.width = 600; textureCanvas.height = 400;
    const w = textureCanvas.width; const h = textureCanvas.height;

    tCtx.fillStyle = '#FF9933'; tCtx.fillRect(0, 0, w, h/3); 
    tCtx.fillStyle = '#FFFFFF'; tCtx.fillRect(0, h/3, w, h/3); 
    tCtx.fillStyle = '#138808'; tCtx.fillRect(0, (h/3)*2, w, h/3); 
    
    const cx = w/2, cy = h/2, radius = (h/3) * 0.45;
    tCtx.beginPath(); tCtx.arc(cx, cy, radius, 0, Math.PI*2);
    tCtx.strokeStyle = '#000080'; tCtx.lineWidth = 4; tCtx.stroke();
    
    tCtx.beginPath(); tCtx.arc(cx, cy, radius * 0.2, 0, Math.PI*2);
    tCtx.fillStyle = '#000080'; tCtx.fill();

    for(let i=0; i<24; i++) {
        let angle = i * (Math.PI / 12);
        tCtx.beginPath(); tCtx.moveTo(cx, cy);
        tCtx.lineTo(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
        tCtx.lineWidth = 2; tCtx.stroke();
    }
}
createFlagTexture();

// ================= TOUCH & MOUSE ROPE DRAG =================
let isDragging = false;
let dragStartY = 0;
let startHoistVal = 0;

function startDrag(clientY) {
    if(hoistProgress >= 1) return; 
    isDragging = true;
    dragStartY = clientY;
    startHoistVal = hoistProgress;
}

function moveDrag(clientY) {
    if(!isDragging) return;
    let dragDist = clientY - dragStartY; 
    let progressAdded = dragDist / 320; 
    
    hoistProgress = Math.max(0, Math.min(1, startHoistVal + progressAdded));
    
    if(hoistProgress >= 1) {
        isDragging = false;
        ropeHitbox.style.pointerEvents = 'none'; 
        dragHint.style.opacity = '0'; // Completely hide text
        setTimeout(() => dragHint.remove(), 400);
        triggerSequence();
    }
}

function endDrag() { isDragging = false; }

ropeHitbox.addEventListener('mousedown', (e) => startDrag(e.clientY));
window.addEventListener('mousemove', (e) => moveDrag(e.clientY));
window.addEventListener('mouseup', endDrag);

ropeHitbox.addEventListener('touchstart', (e) => {
    if(e.touches.length > 0) startDrag(e.touches[0].clientY);
}, {passive: true});

window.addEventListener('touchmove', (e) => {
    if(isDragging && e.touches.length > 0) {
        moveDrag(e.touches[0].clientY);
        e.preventDefault();
    }
}, {passive: false});

window.addEventListener('touchend', endDrag);

function triggerSequence() {
    if(!hasBurstTriggered) {
        triggerFlowerBurst(poleX + 15, poleY); 
        hasBurstTriggered = true;
        
        audioEl.play().catch(e => console.log("Audio prevented", e));
        playBtn.innerText = "Pause";
        anthemStarted = true;
    }
}

// ================= UNIVERSAL CLICK & TOUCH TO BURST FLOWERS =================
function handleUniversalTap(clientX, clientY, target) {
    if(!hasBurstTriggered) return;
    if(target && (target.closest('.panel') || target.closest('#intro-screen') || target.closest('#rope-hitbox'))) return;
    triggerMiniBurst(clientX, clientY);
}

window.addEventListener('click', (e) => handleUniversalTap(e.clientX, e.clientY, e.target));
window.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) {
        handleUniversalTap(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }
}, {passive: true});

// ================= RENDER FLAG =================
function renderFlag() {
    fCtx.clearRect(0, 0, cw, ch);
    
    fCtx.fillStyle = '#444'; fCtx.fillRect(poleX - 15, ch - 80, 30, 80);
    fCtx.fillStyle = '#666'; fCtx.fillRect(poleX - 25, ch - 40, 50, 40);
    
    const gradient = fCtx.createLinearGradient(poleX - 6, 0, poleX + 6, 0);
    gradient.addColorStop(0, "#888"); gradient.addColorStop(0.5, "#eee"); gradient.addColorStop(1, "#555");
    fCtx.fillStyle = gradient;
    fCtx.fillRect(poleX - 6, poleY - 20, 12, ch - poleY + 20);
    
    fCtx.beginPath(); fCtx.arc(poleX, poleY - 25, 12, 0, Math.PI*2);
    fCtx.fillStyle = '#FFD700'; fCtx.fill(); 

    let startFoldY = ch - 120;
    let currentY = startFoldY - ((startFoldY - poleY) * hoistProgress);

    fCtx.strokeStyle = '#fff'; fCtx.lineWidth = 2.5;
    
    fCtx.beginPath();
    fCtx.moveTo(poleX - 4, poleY - 10);
    fCtx.lineTo(poleX - 4, currentY);
    fCtx.stroke();
    
    if(hoistProgress < 1) {
        let rightRopeEnd = startFoldY + ((startFoldY - poleY) * hoistProgress);
        fCtx.beginPath();
        fCtx.moveTo(poleX + 10, poleY - 10);
        fCtx.lineTo(poleX + 10, rightRopeEnd);
        fCtx.stroke();
    }

    if (hoistProgress < 1) {
        fCtx.fillStyle = '#FF9933'; fCtx.fillRect(poleX + 8, currentY, 35, 12);
        fCtx.fillStyle = '#FFFFFF'; fCtx.fillRect(poleX + 8, currentY + 12, 35, 12);
        fCtx.fillStyle = '#138808'; fCtx.fillRect(poleX + 8, currentY + 24, 35, 12);
        return;
    }

    if(unfurlFactor < 1) unfurlFactor += 0.04; 
    if(unfurlFactor > 1) unfurlFactor = 1;

    time += 0.08 * windSpeed;
    const sliceWidth = 4; 
    const segments = (flagW * unfurlFactor) / sliceWidth;
    
    for (let i = 0; i < segments; i++) {
        let x = i * sliceWidth;
        
        let damping = x / flagW; 
        let wave1 = Math.sin(time + (x * 0.015)) * 20;
        let wave2 = Math.sin((time * 1.5) + (x * 0.04)) * 8;
        let waveY = (wave1 + wave2) * damping * (windSpeed * 0.6 + 0.2); 
        let slope = Math.cos(time + (x * 0.015)) * 2;
        
        fCtx.drawImage(
            textureCanvas, 
            (x / flagW) * 600, 0, (sliceWidth / flagW) * 600, 400, 
            poleX + 6 + x, poleY + waveY, sliceWidth + 0.5, flagH 
        );
        
        if(slope > 0) {
            fCtx.fillStyle = `rgba(0,0,0,${(slope * 0.15) * damping})`;
            fCtx.fillRect(poleX + 6 + x, poleY + waveY, sliceWidth + 0.5, flagH);
        } else {
            fCtx.fillStyle = `rgba(255,255,255,${(-slope * 0.15) * damping})`;
            fCtx.fillRect(poleX + 6 + x, poleY + waveY, sliceWidth + 0.5, flagH);
        }
    }
}

// ================= PRE-RENDERED FLOWER BURST =================
const flCanvas = document.getElementById('flower-canvas');
const flCtx = flCanvas.getContext('2d', { alpha: true });

function resizeFlowers() {
    flCanvas.width = window.innerWidth; 
    flCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeFlowers);
resizeFlowers();

const flowerTypes = ['🌸', '🌼', '🏵️', '🌺', '🍃', '🌹'];
const preRenderedFlowers = [];

function preRenderEmojis() {
    flowerTypes.forEach(type => {
        const canvas = document.createElement('canvas');
        canvas.width = 40; canvas.height = 40;
        const ctx = canvas.getContext('2d', { alpha: true });
        ctx.font = '30px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(type, 20, 20);
        preRenderedFlowers.push(canvas);
    });
}
preRenderEmojis();

let flowers = [];

class Flower {
    constructor(startX, startY, isMassive) {
        this.x = startX;
        this.y = startY; 
        this.size = Math.random() * 14 + 10;
        this.cacheIndex = Math.floor(Math.random() * preRenderedFlowers.length);
        
        if (isMassive) {
            let forceX = Math.min(80, window.innerWidth * 0.12);
            this.vx = (Math.random() - 0.5) * forceX; 
            this.vy = -(Math.random() * 35 + 10);
        } else {
            this.vx = (Math.random() - 0.5) * 30;
            this.vy = -(Math.random() * 20 + 5);
        }
        
        this.gravity = 0.45; 
        this.drag = 0.95; 
        this.rotation = Math.random() * 360;
        this.rSpeed = (Math.random() - 0.5) * 25;
        this.stopped = false;
        this.groundLevel = flCanvas.height - (Math.random() * 80);
    }
    update() {
        if(this.stopped) return;
        
        this.vx *= this.drag;
        this.rSpeed *= 0.98; 
        this.vy += this.gravity; 
        this.x += this.vx + (windSpeed * 1.2); 
        this.y += this.vy;
        this.rotation += this.rSpeed;

        if(this.y >= this.groundLevel) {
            this.y = this.groundLevel;
            this.stopped = true;
        }
        
        if(this.x > flCanvas.width + 30) this.x = -30;
        if(this.x < -30) this.x = flCanvas.width + 30;
    }
    draw() {
        flCtx.save();
        flCtx.translate(this.x, this.y);
        flCtx.rotate(this.rotation * Math.PI / 180);
        const scale = this.size / 30; 
        flCtx.scale(scale, scale);
        flCtx.drawImage(preRenderedFlowers[this.cacheIndex], -20, -20);
        flCtx.restore();
    }
}

function triggerFlowerBurst(startX, startY) {
    for(let i = 0; i < 800; i++) {
        flowers.push(new Flower(startX, startY, true));
    }
}

function triggerMiniBurst(startX, startY) {
    for(let i = 0; i < 60; i++) {
        flowers.push(new Flower(startX, startY, false));
    }
}

function renderFlowers() {
    flCtx.clearRect(0, 0, flCanvas.width, flCanvas.height);
    flowers.forEach(f => {
        f.update();
        f.draw();
    });
}

// ================= REALISTIC FIREWORKS SYSTEM =================
const fwCanvas = document.getElementById('fireworks-canvas');
const fwCtx = fwCanvas.getContext('2d', { alpha: true });

function resizeFireworks() {
    fwCanvas.width = window.innerWidth;
    fwCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeFireworks);
resizeFireworks();

let rockets = [];
let particles = [];
// Changed to only white color
const fwColors = ['#FFFFFF'];

class Rocket {
    constructor(targetX, targetY) {
        this.x = targetX + (Math.random() - 0.5) * 80;
        this.y = ch + 20;
        this.targetY = targetY;
        this.speed = Math.random() * 5 + 14;
        this.exploded = false;
        
        // Track coordinate history for smooth trail
        this.history = [];
        // Shortened trail length
        this.trailLength = 8; 
    }
    update() {
        // Record current position
        this.history.push({x: this.x, y: this.y});
        if (this.history.length > this.trailLength) {
            this.history.shift();
        }

        this.y -= this.speed;
        if (this.y <= this.targetY) {
            this.exploded = true;
            explode(this.x, this.y);
        }
    }
    draw() {
        if (this.history.length < 2) return;
        
        fwCtx.beginPath();
        fwCtx.moveTo(this.history[0].x, this.history[0].y);
        for(let i = 1; i < this.history.length; i++) {
            fwCtx.lineTo(this.history[i].x, this.history[i].y);
        }
        fwCtx.lineTo(this.x, this.y);
        
        fwCtx.strokeStyle = '#FFFFFF'; // Changed to White
        fwCtx.lineWidth = 3;
        fwCtx.lineCap = 'round';
        fwCtx.stroke();
        
        // Keep the glowing head
        fwCtx.fillStyle = '#FFFFFF';
        fwCtx.beginPath();
        fwCtx.arc(this.x, this.y, 2, 0, Math.PI * 2);
        fwCtx.fill();
    }
}

class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.color = fwColors[Math.floor(Math.random() * fwColors.length)];
        this.angle = Math.random() * Math.PI * 2;
        
        // Increased speed for a larger, longer burst radius
        this.speed = Math.random() * 10 + 4; 
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
        
        this.alpha = 1;
        // Decreased decay so particles live longer
        this.decay = Math.random() * 0.01 + 0.005;
        
        // Track coordinate history for dynamic visual trail
        this.history = [];
        // Shortened trail length for particles
        this.trailLength = Math.floor(Math.random() * 8) + 6;
    }
    update() {
        // Record current position
        this.history.push({x: this.x, y: this.y});
        if (this.history.length > this.trailLength) {
            this.history.shift();
        }

        this.vx *= 0.96;
        this.vy *= 0.96;
        this.vy += 0.08; // Gravity
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
    }
    draw() {
        if (this.history.length < 2) return;

        fwCtx.save();
        fwCtx.globalAlpha = Math.max(0, this.alpha);
        
        fwCtx.beginPath();
        fwCtx.moveTo(this.history[0].x, this.history[0].y);
        for(let i = 1; i < this.history.length; i++) {
            fwCtx.lineTo(this.history[i].x, this.history[i].y);
        }
        fwCtx.lineTo(this.x, this.y);
        
        fwCtx.strokeStyle = this.color;
        fwCtx.lineWidth = 2.5; 
        fwCtx.lineCap = 'round';
        fwCtx.shadowBlur = 12;
        fwCtx.shadowColor = this.color;
        fwCtx.stroke();
        fwCtx.restore();
    }
}

function explode(x, y) {
    for (let i = 0; i < 70; i++) {
        particles.push(new Particle(x, y));
    }
}

function triggerIntroFireworks() {
    // Launch 5 rockets targeting the upper sky
    const targets = [
        { x: cw * 0.2, y: ch * 0.15 },
        { x: cw * 0.35, y: ch * 0.1 },
        { x: cw * 0.5, y: ch * 0.08 },
        { x: cw * 0.65, y: ch * 0.1 },
        { x: cw * 0.8, y: ch * 0.15 }
    ];

    targets.forEach((t, index) => {
        setTimeout(() => {
            rockets.push(new Rocket(t.x, t.y));
        }, index * 200);
    });

    // Reveal shiny text persistent in sky after fireworks reach top
    setTimeout(() => {
        skyTitle.style.opacity = '1';
    }, 1000);
}

function renderFireworks() {
    fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);

    rockets.forEach((r, index) => {
        r.update();
        r.draw();
        if (r.exploded) rockets.splice(index, 1);
    });

    particles.forEach((p, index) => {
        p.update();
        p.draw();
        if (p.alpha <= 0) particles.splice(index, 1);
    });
}

// ================= MASTER ANIMATION LOOP =================
function animate() {
    renderFireworks();
    renderFlag();
    renderFlowers();
    requestAnimationFrame(animate);
}

animate();