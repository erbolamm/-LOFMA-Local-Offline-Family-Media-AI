// App State
const state = {
    modules: { ai: false, docker: false, system: false, viewer: false },
    currentView: 'dash',
    isViewerActive: false,
    hqMode: false,
    audioEnabled: false,
    isAuthorized: true,
    isAdmin: false,
    isKids: false,
    role: 'guest'
};

// Error Handling Global
async function handleUnauthorized(res) {
    if (res.status === 403) {
        state.isAuthorized = false;
        const data = await res.json();

        // Renderize the "Waiting for Authorization" screen
        document.body.innerHTML = `
            <div style="height: 100vh; display: flex; align-items: center; justify-content: center; background: #05070a; color: white; font-family: 'Outfit', sans-serif; text-align: center; padding: 20px;">
                <div style="max-width: 400px; background: rgba(255,255,255,0.03); padding: 40px; border-radius: 30px; border: 1px solid rgba(255,255,255,0.1); backdrop-filter: blur(20px);">
                    <div style="width: 80px; height: 80px; background: rgba(59, 130, 246, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px;">
                         <div class="loader-ring"></div>
                    </div>
                    <h1 style="font-size: 1.8rem; margin-bottom: 10px;">Acceso en Espera</h1>
                    <p style="font-size: 1rem; color: #94a3b8; line-height: 1.5;">Tu IP <strong>(${data.detail?.ip || 'detectada'})</strong> está siendo verificada por el administrador.</p>
                    <p style="margin-top: 25px; color: #60a5fa; font-size: 0.9rem; font-weight: 500;">Por favor, espera un momento...</p>
                </div>
            </div>
            <style>
                .loader-ring { width: 40px; height: 40px; border: 4px solid rgba(96, 165, 250, 0.1); border-top: 4px solid #60a5fa; border-radius: 50%; animation: spin 1s linear infinite; }
                @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
            </style>
        `;

        // Start polling to see if we've been authorized
        const checkAuth = setInterval(async () => {
            try {
                const testRes = await fetch('/api/whoami');
                const testData = await testRes.json();

                // If we can reach another endpoint successfully, we might be authorized
                // Let's try getting modules as a definitive test
                const authRes = await fetch('/api/modules');
                if (authRes.status === 200) {
                    clearInterval(checkAuth);
                    location.reload(); // Reload once authorized
                }
            } catch (e) { }
        }, 3000);

        throw new Error("No autorizado");
    }
    return res;
}

// Navigation
function showView(viewId) {
    if (!state.isAuthorized) return;

    // Restriction: Kids can ONLY see kids view
    if (state.isKids && viewId !== 'kids') {
        if (window.location.hash !== '#kids') window.location.hash = 'kids';
        return;
    }

    // Restriction: Non-admins (including kids) can't see dash, viewer, or settings
    const adminViews = ['dash', 'viewer', 'settings', 'ai', 'files'];
    if (!state.isAdmin && adminViews.includes(viewId)) {
        const fallback = state.isKids ? 'kids' : 'movies';
        if (window.location.hash !== `#${fallback}`) window.location.hash = fallback;
        return;
    }

    if (state.currentView === viewId && document.getElementById(`view-${viewId}`)?.classList.contains('active')) {
        return; // Already there
    }

    state.currentView = viewId;

    // Update hash without triggering another navigation if possible, 
    // but standard way is just setting it.
    if (window.location.hash !== `#${viewId}`) {
        window.location.hash = viewId;
    }

    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    const targetPanel = document.getElementById(`view-${viewId}`);
    if (targetPanel) {
        targetPanel.classList.add('active');
    }

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const targetNav = document.getElementById(`nav-${viewId}`);
    if (targetNav) {
        targetNav.classList.add('active');
    }

    // Module specific starters/stoppers
    if (viewId === 'viewer' && state.modules.viewer) {
        startViewer();
    } else {
        stopViewer();
    }

    if (viewId === 'files') loadFiles();
    if (viewId === 'settings') loadIPs();
    if (viewId === 'movies') resetMovieView();
}

// Movie Central Logic
async function showMovieCategory(category) {
    try {
        const res = await fetch('/api/system/files');
        await handleUnauthorized(res);
        const allFiles = await res.json();

        const listContainer = document.getElementById('category-movie-list');
        const categoriesDiv = document.getElementById('movie-categories');
        const backBtn = document.getElementById('back-to-cats');

        const movies = allFiles.filter(f => f.category === category && f.type === 'video');

        listContainer.innerHTML = movies.length > 0
            ? movies.map(f => `
                <div class="card" style="padding: 20px; border: 1px solid var(--surface-border); display: flex; justify-content: space-between; align-items: center;">
                    <div onclick="playVideo('${f.name}', '${f.category}')" style="display:flex; align-items:center; gap: 15px; cursor: pointer; flex: 1; overflow: hidden;">
                        <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 50%; color: var(--accent);">
                            <i data-lucide="play"></i>
                        </div>
                        <div style="overflow: hidden;">
                            <div style="font-weight: 600; font-size: 1.1rem; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;">${f.name}</div>
                            <div style="font-size: 0.8rem; color: var(--text-secondary);">${f.size.toFixed(1)} MB</div>
                        </div>
                    </div>
                    <button onclick="downloadFile('${f.name}', '${f.category}')" 
                        style="background:transparent; border:none; color:var(--text-secondary); cursor:pointer; padding:10px; transition:0.2s;" 
                        title="Descargar">
                        <i data-lucide="download"></i>
                    </button>
                </div>
            `).join('')
            : '<p style="text-align:center; grid-column: 1/-1; padding: 40px; color: var(--text-secondary);">No hay películas en esta sección todavía.</p>';

        categoriesDiv.style.display = 'none';
        listContainer.style.display = 'grid';
        backBtn.style.display = 'block';

        lucide.createIcons();
    } catch (e) { console.error(e); }
}

function resetMovieView() {
    document.getElementById('movie-categories').style.display = 'grid';
    document.getElementById('category-movie-list').style.display = 'none';
    document.getElementById('back-to-cats').style.display = 'none';
}

// Multimedia & Files
async function loadFiles() {
    try {
        const res = await fetch('/api/system/files');
        await handleUnauthorized(res);
        const files = await res.json();

        const containers = {
            papis: document.getElementById('list-papis'),
            hermanos: document.getElementById('list-hermanos'),
            compartidos: document.getElementById('list-compartidos'),
            mis_archivos: document.getElementById('list-mis_archivos')
        };

        // Limpiar
        Object.values(containers).forEach(c => { if (c) c.innerHTML = ''; });

        files.forEach(f => {
            const html = `
                <div class="card" style="padding: 15px; border: 1px solid var(--surface-border); display: flex; justify-content: space-between; align-items: center;">
                    <div style="display:flex; align-items:center; gap: 10px; overflow: hidden; flex: 1;">
                        <i data-lucide="${f.type === 'video' ? 'film' : 'file'}" style="color: var(--accent);"></i>
                        <div style="overflow: hidden;">
                            <div style="font-weight:600; font-size: 0.9rem; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;">${f.name}</div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">${f.size < 1 ? (f.size * 1024).toFixed(0) + ' KB' : f.size.toFixed(2) + ' MB'}</div>
                        </div>
                    </div>
                    <div style="display: flex; gap: 5px;">
                        ${f.type === 'video' ? `
                            <button onclick="playVideo('${f.name}', '${f.category}')" 
                                style="background:transparent; border:none; color:var(--accent); cursor:pointer; padding:5px;">
                                <i data-lucide="play-circle" style="width:18px;"></i>
                            </button>
                        ` : ''}
                        <button onclick="downloadFile('${f.name}', '${f.category}')" 
                            style="background:transparent; border:none; color:var(--text-secondary); cursor:pointer; padding:5px;">
                            <i data-lucide="download" style="width:18px;"></i>
                        </button>
                    </div>
                </div>
            `;
            if (f.category === 'papis') containers.papis.innerHTML += html;
            else if (f.category === 'hermanos') containers.hermanos.innerHTML += html;
            else if (f.category === 'compartidos') containers.compartidos.innerHTML += html;
            else containers.mis_archivos.innerHTML += html;
        });

        lucide.createIcons();
    } catch (e) { console.error(e); }
}

function downloadFile(name, category) {
    const url = `/api/files/download/${encodeURIComponent(name)}?category=${category}`;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', name);
    document.body.appendChild(link);
    link.click();
    link.remove();
}

// --- Video Player Pro Logic ---
let videoTimer = null;
let controlsTimeout = null;

async function playVideo(name, category) {
    const overlay = document.getElementById('video-overlay');
    const player = document.getElementById('main-video-player');
    const title = document.getElementById('video-title-pro');
    const warning = document.getElementById('video-format-warning');
    const controls = document.querySelector('.video-controls-pro');

    title.innerText = name;
    overlay.style.display = 'flex';

    // Check format compatibility (simplified)
    const ext = name.split('.').pop().toLowerCase();
    const unsupportedOnMobile = ['avi', 'mkv', 'wmv', 'flv'];
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    if (isMobile && unsupportedOnMobile.includes(ext)) {
        warning.style.display = 'block';
    } else {
        warning.style.display = 'none';
    }

    // Endpoint with Range support
    player.src = `/api/files/stream?filename=${encodeURIComponent(name)}&category=${category}`;

    // Playback Memory
    const savedTime = localStorage.getItem(`video-pos-${name}`);
    if (savedTime && parseFloat(savedTime) > 10) {
        const resume = confirm(`¿Quieres continuar viendo desde ${formatTime(parseFloat(savedTime))}?`);
        if (resume) {
            player.currentTime = parseFloat(savedTime);
        }
    }

    player.play();
    updatePlayPauseIcon();
    setupVideoListeners();

    // Show controls initially
    showControls();
}

function setupVideoListeners() {
    const player = document.getElementById('main-video-player');
    const progressBar = document.getElementById('video-progress-bar');
    const progressContainer = document.getElementById('video-progress-container');
    const timeDisplay = document.getElementById('video-time');
    const container = document.querySelector('.video-container-pro');

    // Update progress
    player.ontimeupdate = () => {
        const percent = (player.currentTime / player.duration) * 100;
        progressBar.style.width = `${percent}%`;
        timeDisplay.innerText = `${formatTime(player.currentTime)} / ${formatTime(player.duration)}`;

        // Save position every 5 seconds
        if (Math.floor(player.currentTime) % 5 === 0) {
            localStorage.setItem(`video-pos-${document.getElementById('video-title-pro').innerText}`, player.currentTime);
        }
    };

    // Click on progress bar to seek
    progressContainer.onclick = (e) => {
        const rect = progressContainer.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        player.currentTime = pos * player.duration;
    };

    // Auto-hide controls
    container.onmousemove = showControls;
    container.onclick = showControls;
    player.onplay = () => updatePlayPauseIcon();
    player.onpause = () => updatePlayPauseIcon();
}

function showControls() {
    const controls = document.querySelector('.video-controls-pro');
    controls.style.opacity = '1';

    if (controlsTimeout) clearTimeout(controlsTimeout);
    controlsTimeout = setTimeout(() => {
        const player = document.getElementById('main-video-player');
        if (!player.paused) {
            controls.style.opacity = '0';
        }
    }, 3000);
}

function togglePlayPause() {
    const player = document.getElementById('main-video-player');
    if (player.paused) player.play();
    else player.pause();
    updatePlayPauseIcon();
}

function updatePlayPauseIcon() {
    const player = document.getElementById('main-video-player');
    const btn = document.getElementById('btn-play-pause');
    btn.innerHTML = player.paused ? '<i data-lucide="play"></i>' : '<i data-lucide="pause"></i>';
    lucide.createIcons();
}

function seekVideo(seconds) {
    const player = document.getElementById('main-video-player');
    player.currentTime += seconds;
}

function changeSpeed() {
    const player = document.getElementById('main-video-player');
    const speed = document.getElementById('playback-speed').value;
    player.playbackRate = parseFloat(speed);
}

function toggleFullscreen() {
    const container = document.querySelector('.video-container-pro');
    if (!document.fullscreenElement) {
        container.requestFullscreen().catch(err => {
            alert(`Error al intentar poner pantalla completa: ${err.message}`);
        });
    } else {
        document.exitFullscreen();
    }
}

function formatTime(seconds) {
    if (isNaN(seconds)) return "00:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function closeVideo() {
    const overlay = document.getElementById('video-overlay');
    const player = document.getElementById('main-video-player');

    // Save final position before closing
    if (player.currentTime > 10) {
        localStorage.setItem(`video-pos-${document.getElementById('video-title-pro').innerText}`, player.currentTime);
    }

    player.pause();
    player.src = "";
    overlay.style.display = 'none';
    if (document.fullscreenElement) document.exitFullscreen();
}

// Uploads & Drag-Drop
function toggleUploadZone() {
    const zone = document.getElementById('upload-zone');
    if (zone.style.display === 'none') {
        zone.style.display = 'block';
        zone.classList.add('animate-slide-down');
    } else {
        zone.style.display = 'none';
        zone.classList.remove('animate-slide-down');
    }
}

async function handleUpload(files) {
    if (!files || files.length === 0) return;

    const progressContainer = document.getElementById('upload-progress-container');
    const progressBar = document.getElementById('upload-progress-bar');
    const percentageText = document.getElementById('upload-percentage');
    const statusText = document.getElementById('upload-status-text');

    progressContainer.style.display = 'block';

    for (const file of files) {
        statusText.innerText = `Subiendo: ${file.name}`;

        const formData = new FormData();
        formData.append('file', file);

        try {
            await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', '/api/files/upload', true);

                xhr.upload.onprogress = (e) => {
                    if (e.lengthComputable) {
                        const percent = Math.round((e.loaded / e.total) * 100);
                        progressBar.style.width = percent + '%';
                        percentageText.innerText = percent + '%';
                    }
                };

                xhr.onload = () => {
                    if (xhr.status === 200) resolve();
                    else reject(new Error('Upload failed'));
                };

                xhr.onerror = () => reject(new Error('Network error'));
                xhr.send(formData);
            });
        } catch (e) {
            console.error("Error subiendo archivo:", e);
            alert(`Error subiendo ${file.name}`);
        }
    }

    statusText.innerText = "¡Completado!";
    progressBar.style.width = '100%';

    // Refresh list
    await loadFiles();

    setTimeout(() => {
        progressContainer.style.display = 'none';
        progressBar.style.width = '0%';
        toggleUploadZone(); // Hide zone after success
    }, 2000);
}

// Event Listeners for Upload Zone
document.addEventListener('DOMContentLoaded', () => {
    const zone = document.getElementById('upload-zone');
    const input = document.getElementById('file-input-hidden');

    if (zone && input) {
        zone.addEventListener('click', () => input.click());

        input.addEventListener('change', (e) => {
            handleUpload(e.target.files);
        });

        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            zone.classList.add('dragging');
        });

        zone.addEventListener('dragleave', () => {
            zone.classList.remove('dragging');
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.classList.remove('dragging');
            handleUpload(e.dataTransfer.files);
        });
    }
});

// SECURITY & IP MANAGEMENT (Agent Responsibility)
async function loadIPs() {
    try {
        const res = await fetch('/api/config/ips');
        await handleUnauthorized(res);
        const config = await res.json();
        const list = document.getElementById('ip-list');
        if (!list) return;

        let html = '';
        const renderedIPs = new Set();

        const renderRow = (ip, role, name, status, deletable) => {
            if (renderedIPs.has(ip)) return '';
            renderedIPs.add(ip);

            const isPending = status === 'pending';
            const bgColor = isPending ? 'rgba(251, 191, 36, 0.1)' : 'rgba(255, 255, 255, 0.03)';
            const borderColor = isPending ? 'var(--warning)' : 'var(--surface-border)';

            const getBtnStyle = (btnRole) => {
                const isActive = role === btnRole;
                if (!isActive) return 'background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.05); color:var(--text-secondary); opacity:0.4;';

                if (btnRole === 'niños') return 'background:var(--warning); border:none; color:white; font-weight:800; box-shadow:0 0 15px rgba(245,158,11,0.5); transform: scale(1.05);';
                if (btnRole === 'mama') return 'background:var(--success); border:none; color:white; font-weight:800; box-shadow:0 0 15px rgba(16,185,129,0.5); transform: scale(1.05);';
                return 'background:var(--accent); border:none; color:white; font-weight:800; box-shadow:0 0 15px rgba(59,130,246,0.5); transform: scale(1.05);';
            };

            return `
                <div style="display:flex; justify-content:space-between; align-items:center; background: ${bgColor}; padding: 15px; border-radius: 16px; border: 1px solid ${borderColor}; margin-bottom:12px; transition: 0.3s;">
                    <div style="display:flex; flex-direction:column; gap:4px;">
                        <span style="font-weight:700; display:flex; align-items:center; gap:8px; font-size:1.05rem;">
                            <i data-lucide="${isPending ? 'alert-circle' : 'monitor'}" style="width:18px; color: ${isPending ? 'var(--warning)' : 'var(--accent)'}"></i>
                            ${ip}
                        </span>
                        <span style="font-size:0.8rem; opacity:0.7; margin-left:26px;">
                            ${name}
                        </span>
                    </div>
                    <div style="display:flex; gap:6px; align-items:center;">
                        <div style="display:flex; background:rgba(0,0,0,0.2); padding:4px; border-radius:10px; gap:4px; margin-right:8px;">
                            <button onclick="authorizeIP('${ip}', 'niños')" style="${getBtnStyle('niños')} padding:6px 12px; border-radius:8px; font-size:0.75rem; cursor:pointer; transition:0.2s;">Niños</button>
                            <button onclick="authorizeIP('${ip}', 'mama')" style="${getBtnStyle('mama')} padding:6px 12px; border-radius:8px; font-size:0.75rem; cursor:pointer; transition:0.2s;">Mamá</button>
                            <button onclick="authorizeIP('${ip}', 'admin')" style="${getBtnStyle('admin')} padding:6px 12px; border-radius:8px; font-size:0.75rem; cursor:pointer; transition:0.2s;">Admin</button>
                        </div>
                        ${deletable ? `
                            <button onclick="removeIP('${ip}')" style="background:rgba(239,68,68,0.1); border:none; color:var(--danger); cursor:pointer; padding:8px; border-radius:10px; transition:0.2s;" title="Eliminar">
                                <i data-lucide="trash-2" style="width:18px;"></i>
                            </button>
                        ` : `
                            <div style="display:flex; align-items:center; gap:8px; background:rgba(59,130,246,0.1); padding:6px 15px; border-radius:10px; color:var(--accent); font-weight:700; font-size:0.8rem;" title="Este dispositivo es el servidor LOFMA">
                                <i data-lucide="shield" style="width:14px;"></i> LOCAL
                            </div>
                        `}
                    </div>
                </div>
            `;
        };

        // 1. Authorized Devices
        const entries = config.authorized_ips || {};
        Object.keys(entries).forEach(ip => {
            if (entries[ip].enabled) {
                const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === 'localhost';
                html += renderRow(ip, entries[ip].role, entries[ip].name || 'Dispositivo', 'authorized', !isLocal);
            }
        });

        // 2. Pending Requests
        if (config.pending_ips && Object.keys(config.pending_ips).length > 0) {
            Object.keys(config.pending_ips).forEach(ip => {
                if (renderedIPs.has(ip)) return;
                html += renderRow(ip, 'pendiente', 'Nueva Solicitud', 'pending', true);
            });
        }

        // 3. Suffixes
        const suffixes = config.authorized_suffixes || {};
        Object.keys(suffixes).forEach(suffix => {
            html += `
                <div style="display:flex; justify-content:space-between; align-items:center; background: rgba(59, 130, 246, 0.05); padding: 15px; border-radius: 16px; border: 1px solid var(--accent-glow); margin-bottom:12px; opacity:0.8;">
                    <div style="display:flex; flex-direction:column; gap:4px;">
                        <span style="font-weight:700; display:flex; align-items:center; gap:8px; font-size:1.05rem;">
                            <i data-lucide="network" style="width:18px; color: var(--accent)"></i>
                            Red: *${suffix}
                        </span>
                        <span style="font-size:0.8rem; opacity:0.7; margin-left:26px;">Acceso Administrador Automático LOFMA</span>
                    </div>
                    <i data-lucide="lock" style="width:18px; color:var(--text-secondary); margin-right:15px;"></i>
                </div>
            `;
        });

        list.innerHTML = html || '<p style="text-align:center; padding:20px; opacity:0.5;">No hay dispositivos registrados.</p>';
        lucide.createIcons();
    } catch (e) { console.error(e); }
}

async function authorizeIP(ip, role) {
    try {
        console.log(`LOFMA: Asignando rol ${role} a ${ip}...`);
        const res = await fetch('/api/config/ips', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ip, role })
        });
        if (res.status === 403) { await handleUnauthorized(res); return; }

        // Small delay to ensure server-side save is finished before re-polling
        setTimeout(loadIPs, 350);
    } catch (e) { console.error("Error en authorizeIP LOFMA:", e); }
}

async function removeIP(ip) {
    if (!confirm(`¿Desautorizar definitivamente el dispositivo ${ip}?`)) return;
    try {
        const res = await fetch(`/api/config/ips/${ip}`, { method: 'DELETE' });
        await handleUnauthorized(res);
        loadIPs();
    } catch (e) { }
}

// System Optimization
async function updateStats() {
    if (!state.modules.system && state.currentView !== 'dash') return;
    try {
        const res = await fetch('/api/system/stats');
        await handleUnauthorized(res);
        const data = await res.json();
        if (document.getElementById('stat-cpu')) document.getElementById('stat-cpu').innerText = `${Math.round(data.cpu)}%`;
        if (document.getElementById('stat-ram')) document.getElementById('stat-ram').innerText = `${Math.round(data.ram)}%`;
        if (document.getElementById('stat-disk')) document.getElementById('stat-disk').innerText = `${Math.round(data.disk)}%`;
    } catch (e) { }
}

async function cleanSystem() {
    if (!confirm("Esto cerrará procesos no esenciales para video. ¿Continuar?")) return;
    try {
        const res = await fetch('/api/system/clean', { method: 'POST' });
        await handleUnauthorized(res);
        const data = await res.json();
        alert(`Limpieza realizada. Procesos cerrados: ${data.killed.length}`);
    } catch (e) { }
}

// Module Management
async function toggleModule(name, enabled) {
    try {
        const res = await fetch(`/api/modules/${name}?enabled=${enabled}`, { method: 'POST' });
        await handleUnauthorized(res);
        state.modules[name] = enabled;
        updateUIModule(name, enabled);
    } catch (e) { }
}

function updateUIModule(name, enabled) {
    const statusEl = document.getElementById(`status-${name}`);
    const toggleEl = document.getElementById(`toggle-${name}`);
    if (toggleEl) toggleEl.checked = enabled;
    if (statusEl) {
        statusEl.innerText = enabled ? "Activo" : "Apagado";
        statusEl.className = enabled ? "status-badge on" : "status-badge off";
    }
}

async function syncModules() {
    try {
        const res = await fetch('/api/modules');
        await handleUnauthorized(res);
        const modules = await res.json();
        for (const [name, enabled] of Object.entries(modules)) {
            state.modules[name] = enabled;
            updateUIModule(name, enabled);
        }
    } catch (e) { }
}

// Initializations
async function initApp() {
    try {
        const res = await fetch('/api/whoami');
        const data = await res.json();
        const ipEl = document.getElementById('client-ip-display');
        if (ipEl) ipEl.innerText = `IP: ${data.ip}`;

        state.isAdmin = data.is_admin;
        state.isKids = data.is_kids;
        state.role = data.role;

        // UI Adjustments based on role
        if (state.isKids) {
            document.body.classList.add('kids-mode');
            const nav = document.querySelector('.bottom-nav');
            const header = document.querySelector('header');
            if (nav) nav.style.display = 'none';
            if (header) header.style.display = 'none';
        } else if (!state.isAdmin) {
            document.querySelectorAll('#nav-dash, #nav-viewer, #nav-settings').forEach(el => {
                if (el) el.style.display = 'none';
            });
        }

        if (state.isAdmin) {
            const adminBadge = document.getElementById('admin-badge');
            if (adminBadge) adminBadge.style.display = 'inline-block';
        }

        // Handle path persistence
        const handleHash = () => {
            const defaultView = state.isKids ? 'kids' : (state.isAdmin ? 'dash' : 'movies');
            const hash = window.location.hash.replace('#', '') || defaultView;
            showView(hash);
        };

        window.addEventListener('hashchange', handleHash);

        // Initial sync and view setup
        await syncModules();
        handleHash();

        // Background loops
        setInterval(updateStats, 3000);

        // Auto-Refresh on Role Change: This ensures the view updates automatically 
        // if the admin changes the role of this device from another device.
        setInterval(async () => {
            try {
                const res = await fetch('/api/whoami');
                const data = await res.json();
                if (data.role !== state.role) {
                    console.log("Detectado cambio de rol, recargando...");
                    location.reload();
                }
            } catch (e) { }
        }, 5000);

        setInterval(() => {
            if (state.currentView === 'settings' && state.isAdmin) loadIPs();
        }, 5000);
        updateStats();

        lucide.createIcons();
    } catch (e) {
        console.error("Initialization error:", e);
    }
}

initApp();

// --- ZONA KIDS LOGIC ---
function showKidsMenu(menu) {
    const menus = ['kids-main-menu', 'kids-content-list', 'kids-games-menu', 'memory-game-container', 'external-game-container'];
    menus.forEach(m => document.getElementById(m).style.display = 'none');

    if (menu === 'main') document.getElementById('kids-main-menu').style.display = 'grid';
    else if (menu === 'games') document.getElementById('kids-games-menu').style.display = 'grid';
    else if (menu === 'memory') document.getElementById('memory-game-container').style.display = 'block';
    if (menu === 'external') {
        document.getElementById('external-game-container').style.display = 'block';
    } else {
        document.getElementById('kids-external-iframe').src = '';
    }

    lucide.createIcons();
}

async function showKidsContent(type) {
    showKidsMenu('main'); // Reset view state
    const res = await fetch('/api/system/files');
    const files = await res.json();

    // Filter logic: siblings folder for movies/series
    const folder = 'hermanos';
    const filtered = files.filter(f => f.category === folder && f.type === 'video');

    const grid = document.getElementById('kids-items-grid');
    grid.innerHTML = filtered.map(f => `
        <div class="kids-card ${type === 'movies' ? 'movies' : 'series'}" onclick="playVideo('${f.name}', '${f.category}')">
            <div class="kids-icon"><i data-lucide="${type === 'movies' ? 'film' : 'tv'}"></i></div>
            <h3>${f.name.split('.')[0]}</h3>
        </div>
    `).join('') || '<p style="color:white; grid-column:1/-1;">No hay nada por aquí todavía...</p>';

    document.getElementById('kids-main-menu').style.display = 'none';
    document.getElementById('kids-content-list').style.display = 'block';
    lucide.createIcons();
}

// Memory Game Implementation
let memoryCards = [];
let flippedCards = [];
let matchedPairs = 0;
let canFlip = true;

const emojis = {
    1: ['🦁', '🐘', '🦒', '🐸', '🦁', '🐘', '🦒', '🐸'],
    2: ['🍎', '🍌', '🍉', '🍓', '🍎', '🍌', '🍉', '🍓'],
    3: ['😎', '🥳', '🤡', '👻', '😎', '🥳', '🤡', '👻']
};

function startMemoryGame(level) {
    showKidsMenu('memory');
    const board = document.getElementById('memory-board');
    board.innerHTML = '';
    flippedCards = [];
    matchedPairs = 0;
    canFlip = true;
    document.getElementById('memory-score').innerText = '0';
    document.getElementById('memory-level').innerText = level;

    // Shuffle
    const deck = [...emojis[level]].sort(() => Math.random() - 0.5);

    deck.forEach((emoji, index) => {
        const card = document.createElement('div');
        card.className = 'memory-card';
        card.dataset.emoji = emoji;
        card.dataset.index = index;
        card.innerHTML = '❓';
        card.onclick = () => flipCard(card);
        board.appendChild(card);
    });
}

function flipCard(card) {
    if (!canFlip || flippedCards.includes(card) || card.classList.contains('matched')) return;

    card.classList.add('flipped');
    card.innerHTML = card.dataset.emoji;
    flippedCards.push(card);

    if (flippedCards.length === 2) {
        canFlip = false;
        checkMatch();
    }
}

function checkMatch() {
    const [c1, c2] = flippedCards;
    const match = c1.dataset.emoji === c2.dataset.emoji;

    if (match) {
        c1.classList.add('matched');
        c2.classList.add('matched');
        matchedPairs++;
        document.getElementById('memory-score').innerText = matchedPairs;
        flippedCards = [];
        canFlip = true;
        if (matchedPairs === 4) {
            setTimeout(() => {
                alert("¡FELICIDADES! 🎉 Lo has logrado.");
                showKidsMenu('games');
            }, 500);
        }
    } else {
        setTimeout(() => {
            c1.classList.remove('flipped');
            c2.classList.remove('flipped');
            c1.innerHTML = '❓';
            c2.innerHTML = '❓';
            flippedCards = [];
            canFlip = true;
        }, 1000);
    }
}

function openExternalGame() {
    showKidsMenu('external');
    // Selecting a high quality, safe educational game for kids
    // Quick, Draw! is a good choice as requested
    document.getElementById('kids-external-iframe').src = 'https://quickdraw.withgoogle.com/';
}
