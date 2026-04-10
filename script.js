/**
 * PhysicsPro Simulation Logic
 * Author: Antigravity AI
 */

class PhysicsSim {
    constructor() {
        this.initElements();
        this.initState();
        this.initCanvases();
        this.attachEventListeners();
        this.startLoop();
    }

    initElements() {
        // Canvases
        this.simCanvas = document.getElementById('simCanvas');
        this.graphCanvas = document.getElementById('graphCanvas');
        this.simCtx = this.simCanvas.getContext('2d');
        this.graphCtx = this.graphCanvas.getContext('2d');

        // Controls
        this.btnPlayPause = document.getElementById('btn-play-pause');
        this.btnPrev = document.getElementById('btn-prev');
        this.btnNext = document.getElementById('btn-next');
        this.btnReset = document.getElementById('btn-reset');
        
        this.inputAmplitude = document.getElementById('input-amplitude');
        this.inputOmega = document.getElementById('input-omega');
        this.inputPhase = document.getElementById('input-phase');
        
        this.valAmplitude = document.getElementById('val-amplitude');
        this.valOmega = document.getElementById('val-omega');
        this.valPhase = document.getElementById('val-phase');

        this.modeButtons = document.querySelectorAll('.mode-btn');
        this.graphSelector = document.getElementById('graph-type');
        this.statusDot = document.querySelector('.dot');
        this.statusText = document.getElementById('status-text');

        // Data Readouts
        this.dataX = document.getElementById('data-x');
        this.dataV = document.getElementById('data-v');
        this.dataT = document.getElementById('data-t');
        this.posBadge = document.getElementById('position-badge');
    }

    initState() {
        this.state = {
            isPlaying: false,
            mode: 'circular', // circular, spring, pendulum
            graphType: 'xt',
            time: 0,
            dt: 0.016, // roughly 60fps
            amplitude: 100,
            omega: 2.0,
            phase: 0,
            history: [], // For graphing
            maxHistory: 500
        };
    }

    initCanvases() {
        this.resizeCanvases();
        window.addEventListener('resize', () => this.resizeCanvases());
    }

    resizeCanvases() {
        const simRect = this.simCanvas.parentElement.getBoundingClientRect();
        const graphRect = this.graphCanvas.parentElement.getBoundingClientRect();
        
        this.simCanvas.width = simRect.width;
        this.simCanvas.height = simRect.height;
        this.graphCanvas.width = graphRect.width;
        this.graphCanvas.height = graphRect.height;
    }

    attachEventListeners() {
        this.btnPlayPause.addEventListener('click', () => this.togglePlay());
        this.btnReset.addEventListener('click', () => this.resetSimulation());
        this.btnNext.addEventListener('click', () => this.step(1));
        this.btnPrev.addEventListener('click', () => this.step(-1));

        this.inputAmplitude.addEventListener('input', (e) => {
            this.state.amplitude = parseFloat(e.target.value);
            this.valAmplitude.textContent = this.state.amplitude;
            this.resetOnParamChange();
        });

        this.inputOmega.addEventListener('input', (e) => {
            this.state.omega = parseFloat(e.target.value);
            this.valOmega.textContent = this.state.omega.toFixed(1);
            this.resetOnParamChange();
        });

        this.inputPhase.addEventListener('input', (e) => {
            this.state.phase = parseFloat(e.target.value);
            this.valPhase.textContent = this.state.phase.toFixed(2);
            this.resetOnParamChange();
        });

        this.modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.modeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.state.mode = btn.dataset.mode;
                this.resetSimulation();
            });
        });

        this.graphSelector.addEventListener('change', (e) => {
            this.state.graphType = e.target.value;
            this.state.history = []; // Clear history on graph change
        });
    }

    togglePlay() {
        this.state.isPlaying = !this.state.isPlaying;
        this.btnPlayPause.innerHTML = this.state.isPlaying ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
        this.statusText.textContent = this.state.isPlaying ? 'Đang chạy' : 'Đã tạm dừng';
        this.statusDot.style.background = this.state.isPlaying ? '#4ade80' : '#f87171';
        this.statusDot.style.boxShadow = this.state.isPlaying ? '0 0 10px #4ade80' : '0 0 10px #f87171';
    }

    resetSimulation() {
        this.state.time = 0;
        this.state.history = [];
        if (this.state.isPlaying) this.togglePlay();
        this.updatePhysics();
    }

    resetOnParamChange() {
        this.state.time = 0;
        this.state.history = [];
        this.updatePhysics();
    }

    step(dir) {
        if (this.state.isPlaying) this.togglePlay();
        this.state.time += dir * this.state.dt * 2;
        if (this.state.time < 0) this.state.time = 0;
        this.updatePhysics();
    }

    startLoop() {
        const loop = () => {
            if (this.state.isPlaying) {
                this.state.time += this.state.dt;
            }
            this.updatePhysics();
            this.draw();
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    updatePhysics() {
        const { amplitude, omega, phase, time } = this.state;
        const x = amplitude * Math.cos(omega * time + phase);
        const v = -amplitude * omega * Math.sin(omega * time + phase);
        const a = -amplitude * omega * omega * Math.cos(omega * time + phase);
        
        // Energy (normalized for visualization)
        // E_k = 0.5 * m * v^2, E_p = 0.5 * k * x^2
        // Since m and k are related to omega: k/m = omega^2.
        // Let m = 1, then k = omega^2
        const Ek = 0.5 * v * v;
        const Ep = 0.5 * (omega * omega) * (x * x);

        this.currentPhysics = { x, v, a, Ek, Ep };

        // Update readouts
        this.dataX.textContent = (x / 100).toFixed(2);
        this.dataV.textContent = (v / 100).toFixed(2);
        this.dataT.textContent = time.toFixed(2);

        // Check special positions
        let posText = "Vị trí: Bình thường";
        const absX = Math.abs(x);
        if (absX > amplitude - 0.5) {
             posText = x > 0 ? "Vị trí: Biên dương (+A)" : "Vị trí: Biên âm (-A)";
        } else if (absX < 2) {
             posText = "Vị trí: Cân bằng (VTCB)";
        }
        this.posBadge.textContent = posText;

        // Add to history
        let val;
        switch(this.state.graphType) {
            case 'xt': val = x; break;
            case 'vt': val = v / omega; break; // Scale for visual consistency
            case 'at': val = a / (omega * omega); break;
            case 'energy': val = { Ek, Ep, Et: Ek + Ep }; break;
        }

        if (this.state.isPlaying) {
            this.state.history.push({ t: this.state.time, val });
            if (this.state.history.length > this.state.maxHistory) {
                this.state.history.shift();
            }
        }
    }

    draw() {
        this.drawSimulation();
        this.drawGraph();
    }

    drawSimulation() {
        const ctx = this.simCtx;
        const w = this.simCanvas.width;
        const h = this.simCanvas.height;
        const centerX = w / 2;
        const centerY = h / 2;
        const { x } = this.currentPhysics;
        const A = this.state.amplitude;

        ctx.clearRect(0, 0, w, h);

        // Grid/Axis
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        ctx.moveTo(0, centerY); ctx.lineTo(w, centerY);
        ctx.moveTo(centerX, 0); ctx.lineTo(centerX, h);
        ctx.stroke();

        if (this.state.mode === 'circular') {
            // Draw Circle
            ctx.strokeStyle = 'rgba(0, 210, 255, 0.2)';
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(centerX, centerY, A, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Draw Radius Line
            const angle = this.state.omega * this.state.time + this.state.phase;
            const px = centerX + A * Math.cos(angle);
            const py = centerY - A * Math.sin(angle); // Canvas Y is inverted

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(px, py);
            ctx.stroke();

            // Moving Point M
            ctx.fillStyle = '#00d2ff';
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 10; ctx.shadowColor = '#00d2ff';
            ctx.fill();
            ctx.shadowBlur = 0;

            // Projection line
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px, centerY);
            ctx.stroke();
            ctx.setLineDash([]);

            // SHM projection point P
            ctx.fillStyle = '#9d50bb';
            ctx.beginPath();
            ctx.arc(px, centerY, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 15; ctx.shadowColor = '#9d50bb';
            ctx.fill();
            ctx.shadowBlur = 0;

            // Labels
            ctx.fillStyle = '#fff';
            ctx.font = '12px Outfit';
            ctx.fillText('M', px + 10, py - 10);
            ctx.fillText('P (SHM)', px - 20, centerY + 25);
            ctx.fillText('O', centerX - 15, centerY + 15);
        } 
        else if (this.state.mode === 'spring') {
            const springY = centerY - 50;
            const springX = centerX + x;

            // Draw Wall
            ctx.fillStyle = '#334155';
            ctx.fillRect(centerX - A - 40, springY - 20, 10, 80);

            // Draw Spring
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            const wallX = centerX - A - 30;
            ctx.moveTo(wallX, springY + 20);
            
            const segments = 20;
            const springLen = springX - wallX;
            for(let i=0; i<=segments; i++) {
                const sx = wallX + (springLen / segments) * i;
                const sy = springY + 20 + (i % 2 === 0 ? -15 : 15);
                ctx.lineTo(sx, sy);
            }
            ctx.stroke();

            // Draw Mass
            ctx.fillStyle = '#00d2ff';
            ctx.fillRect(springX, springY, 40, 40);
            ctx.shadowBlur = 20; ctx.shadowColor = '#00d2ff';
            ctx.strokeRect(springX, springY, 40, 40);
            ctx.shadowBlur = 0;

            // Axis
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.beginPath();
            ctx.moveTo(centerX - A - 20, springY + 60);
            ctx.lineTo(centerX + A + 60, springY + 60);
            ctx.stroke();
            
            // X-markers
            ctx.fillStyle = '#94a3b8';
            ctx.fillText('-A', centerX - A, springY + 75);
            ctx.fillText('O', centerX, springY + 75);
            ctx.fillText('+A', centerX + A, springY + 75);
        }
        else if (this.state.mode === 'pendulum') {
            const pivotX = centerX;
            const pivotY = centerY - 100;
            const length = 180;
            
            // Equation for angle: theta = (A/length) * cos(omega * t + phase)
            const theta = (A / length) * Math.cos(this.state.omega * this.state.time + this.state.phase);
            
            const bx = pivotX + length * Math.sin(theta);
            const by = pivotY + length * Math.cos(theta);

            // Path arc
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.beginPath();
            ctx.arc(pivotX, pivotY, length, Math.PI/2 - A/length, Math.PI/2 + A/length);
            ctx.stroke();

            // Pivot
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(pivotX, pivotY, 4, 0, Math.PI*2);
            ctx.fill();

            // Rod
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(pivotX, pivotY);
            ctx.lineTo(bx, by);
            ctx.stroke();

            // Bob
            const grad = ctx.createRadialGradient(bx, by, 2, bx, by, 15);
            grad.addColorStop(0, '#00d2ff');
            grad.addColorStop(1, '#9d50bb');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(bx, by, 15, 0, Math.PI*2);
            ctx.fill();
            ctx.shadowBlur = 15; ctx.shadowColor = '#00d2ff';
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    drawGraph() {
        const ctx = this.graphCtx;
        const w = this.graphCanvas.width;
        const h = this.graphCanvas.height;
        const centerY = h / 2;
        const history = this.state.history;

        ctx.clearRect(0, 0, w, h);

        if (history.length < 2) return;

        // Axis
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.moveTo(0, centerY); ctx.lineTo(w, centerY);
        ctx.stroke();

        const xStep = w / this.state.maxHistory;

        if (this.state.graphType === 'energy') {
            // Draw Ek, Ep
            const scale = h / (this.state.amplitude * this.state.amplitude * this.state.omega * this.state.omega * 0.6); // Auto scale
            
            // Ep
            ctx.strokeStyle = '#9d50bb';
            ctx.beginPath();
            history.forEach((point, i) => {
                const gx = i * xStep;
                const gy = h - 20 - point.val.Ep * scale;
                if(i === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
            });
            ctx.stroke();

            // Ek
            ctx.strokeStyle = '#00d2ff';
            ctx.beginPath();
            history.forEach((point, i) => {
                const gx = i * xStep;
                const gy = h - 20 - point.val.Ek * scale;
                if(i === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
            });
            ctx.stroke();

            // Total Energy (Et)
            ctx.strokeStyle = '#ffffff';
            ctx.setLineDash([5, 2]);
            ctx.beginPath();
            const ty = h - 20 - history[0].val.Et * scale;
            ctx.moveTo(0, ty); ctx.lineTo(w, ty);
            ctx.stroke();
            ctx.setLineDash([]);

            // Legend
            ctx.fillStyle = '#00d2ff'; ctx.fillText('Động năng (Ek)', 10, 20);
            ctx.fillStyle = '#9d50bb'; ctx.fillText('Thế năng (Ep)', 10, 35);
            ctx.fillStyle = '#fff'; ctx.fillText('Cơ năng (E)', 10, 50);

        } else {
            // Standard wave graphs
            ctx.strokeStyle = this.state.graphType === 'xt' ? '#00d2ff' : (this.state.graphType === 'vt' ? '#9d50bb' : '#f472b6');
            ctx.lineWidth = 2;
            ctx.beginPath();

            const yScale = (h / 2.5) / this.state.amplitude;

            history.forEach((point, i) => {
                const gx = i * xStep;
                const gy = centerY - point.val * yScale;
                if (i === 0) ctx.moveTo(gx, gy);
                else ctx.lineTo(gx, gy);
            });

            ctx.stroke();
            
            // Marker for current point
            const lastIdx = history.length - 1;
            const lx = lastIdx * xStep;
            const ly = centerY - history[lastIdx].val * yScale;
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(lx, ly, 4, 0, Math.PI*2);
            ctx.fill();
        }
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    window.app = new PhysicsSim();
});
