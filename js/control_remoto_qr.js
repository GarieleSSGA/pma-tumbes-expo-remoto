/**
 * control_remoto_qr.js
 * Control Remoto vía QR desde el celular sin servidor propio (HTTPS SSE via ntfy.sh).
 * Funciona en GitHub Pages incluso con PC y celular en redes distintas (Wi-Fi / 4G / 5G).
 */

window.RemoteQRController = (function () {
    'use strict';

    let roomId = '';
    let es = null;
    let connected = false;
    let lastMsgTime = 0;

    function generateRoomId() {
        const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
        let code = '';
        for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
        return 'pma-tumbes-' + code;
    }

    function getControlUrl() {
        const base = window.location.href.split('?')[0].split('#')[0].replace(/index\.html$/i, '');
        const cleanBase = base.endsWith('/') ? base : (base + '/');
        return `${cleanBase}control.html?room=${encodeURIComponent(roomId)}`;
    }

    function publishState(slideIdx) {
        if (!roomId) return;
        fetch(`https://ntfy.sh/${roomId}-state`, {
            method: 'POST',
            body: JSON.stringify({ slide: slideIdx, ts: Date.now() })
        }).catch(() => {});
    }

    function renderQR() {
        const url = getControlUrl();
        const box = document.getElementById('qr-code-box');
        const linkEl = document.getElementById('qr-direct-link');
        const codeEl = document.getElementById('qr-room-code');
        if (codeEl) codeEl.textContent = roomId.toUpperCase();
        if (linkEl) { linkEl.href = url; linkEl.textContent = url; }
        if (!box) return;
        box.innerHTML = '';

        if (window.QRCode) {
            new window.QRCode(box, {
                text: url,
                width: 224,
                height: 224,
                colorDark: '#0f172a',
                colorLight: '#ffffff',
                correctLevel: window.QRCode.CorrectLevel.M
            });
        } else {
            const img = document.createElement('img');
            img.src = `https://api.qrserver.com/v1/create-qr-code/?size=224x224&data=${encodeURIComponent(url)}`;
            img.alt = 'Código QR Control Remoto';
            img.style.width = '224px';
            img.style.height = '224px';
            box.appendChild(img);
        }
    }

    function setConnectedUI(isConn) {
        connected = isConn;
        const btn = document.getElementById('btn-remote-qr');
        const status = document.getElementById('qr-status-pill');
        if (btn) {
            btn.textContent = isConn ? '🟢 Celular Conectado' : '📱 Control Celular (QR)';
            btn.classList.toggle('is-connected', isConn);
        }
        if (status) {
            status.textContent = isConn ? '✅ Celular conectado · Listo para exponer' : '⏳ Escanea el QR con la cámara de tu celular';
            status.classList.toggle('is-connected', isConn);
        }
    }

    function handleCommand(data) {
        if (!data || !data.cmd) return;
        if (data.ts && data.ts <= lastMsgTime) return;
        if (data.ts) lastMsgTime = data.ts;

        if (!connected) {
            setConnectedUI(true);
            setTimeout(() => closeModal(), 900);
        }

        switch (data.cmd) {
            case 'hello':
                if (typeof window.getCurrentSlideIdx === 'function') {
                    publishState(window.getCurrentSlideIdx());
                }
                break;
            case 'next':
                if (typeof window.goSlide === 'function' && typeof window.getCurrentSlideIdx === 'function') {
                    window.goSlide(window.getCurrentSlideIdx() + 1);
                }
                break;
            case 'prev':
                if (typeof window.goSlide === 'function' && typeof window.getCurrentSlideIdx === 'function') {
                    window.goSlide(window.getCurrentSlideIdx() - 1);
                }
                break;
            case 'goSlide':
                if (typeof window.goSlide === 'function') window.goSlide(Number(data.val));
                break;
            case 'mod00_select':
                if (typeof window.selectMod00 === 'function') window.selectMod00(data.val);
                break;
            case 'mod00_wind':
                if (typeof window.toggleMod00Wind === 'function') window.toggleMod00Wind();
                break;
            case 'mod01_step':
                if (typeof window.selectSimStep === 'function') window.selectSimStep(Number(data.val));
                break;
            case 'mod01_cam': {
                const btns = document.querySelectorAll('#slide-6 .sim-cam-btn');
                const idxMap = { general: 0, union_base: 1, baches: 2, campamento: 3, residuos: 4, vigia: 5 };
                if (typeof window.setSimCam === 'function') window.setSimCam(data.val, btns[idxMap[data.val]]);
                break;
            }
            case 'mod01_play':
                if (typeof window.toggleSimPlay === 'function') window.toggleSimPlay();
                break;
            case 'mod02_spray':
                if (typeof window.toggleM2Spray === 'function') window.toggleM2Spray(document.getElementById('m2-btn-spray'));
                break;
            case 'mod02_fuel':
                if (typeof window.toggleM2Fuel === 'function') window.toggleM2Fuel(document.getElementById('m2-btn-fuel'));
                break;
            case 'mod02_tarp':
                if (typeof window.toggleM2Tarp === 'function') window.toggleM2Tarp(document.getElementById('m2-btn-tarp'));
                break;
            case 'mod02_play':
                if (typeof window.toggleM2Play === 'function') window.toggleM2Play();
                break;
            case 'mod02_cam': {
                const btns = document.querySelectorAll('#slide-7 .sim-cam-btn');
                const idxMap = { convoy: 0, tambor: 1, filtros: 2, tolva: 3, pq200: 4 };
                if (typeof window.setM2Cam === 'function') window.setM2Cam(data.val, btns[idxMap[data.val]]);
                break;
            }
            case 'mod03_layer': {
                const btns = document.querySelectorAll('#m3-layers .sim-step');
                if (typeof window.selectM3Layer === 'function') window.selectM3Layer(Number(data.val), btns[Number(data.val)]);
                break;
            }
            case 'mod03_spray':
                if (typeof window.toggleM3Spray === 'function') window.toggleM3Spray(document.getElementById('m3-btn-spray'));
                break;
            case 'mod03_fuel':
                if (typeof window.toggleM3Fuel === 'function') window.toggleM3Fuel(document.getElementById('m3-btn-fuel'));
                break;
            case 'mod03_play':
                if (typeof window.toggleM3Play === 'function') window.toggleM3Play();
                break;
            case 'mod03_cam': {
                const btns = document.querySelectorAll('#slide-8 .sim-cam-btn');
                const idxMap = { general: 0, motoniveladora: 1, cisterna: 2, rodillo: 3, densidad: 4 };
                if (typeof window.setM3Cam === 'function') window.setM3Cam(data.val, btns[idxMap[data.val]]);
                break;
            }
            case 'mod04_stage': {
                const btns = document.querySelectorAll('#m4-stages .sim-step');
                if (typeof window.selectM4Stage === 'function') window.selectM4Stage(Number(data.val), btns[Number(data.val)]);
                break;
            }
            case 'mod04_gas':
                if (typeof window.toggleM4Gas === 'function') window.toggleM4Gas(document.getElementById('m4-btn-gas'));
                break;
            case 'mod04_spill':
                if (typeof window.toggleM4Spill === 'function') window.toggleM4Spill(document.getElementById('m4-btn-spill'));
                break;
            case 'mod04_play':
                if (typeof window.toggleM4Play === 'function') window.toggleM4Play();
                break;
            case 'mod04_cam': {
                const btns = document.querySelectorAll('#slide-9 .sim-cam-btn');
                const idxMap = { general: 0, imprimador: 1, pavimentadora: 2, rodillos: 3, monitoreo_gases: 4 };
                if (typeof window.setM4Cam === 'function') window.setM4Cam(data.val, btns[idxMap[data.val]]);
                break;
            }
            case 'mod05_msg': {
                const ifr = document.getElementById('contingencias-iframe');
                if (ifr && ifr.contentWindow) {
                    ifr.contentWindow.postMessage({ type: 'pma_remote', action: data.action, val: data.val }, '*');
                }
                break;
            }
            case 'cam_orbit': {
                const idx = typeof window.getCurrentSlideIdx === 'function' ? window.getCurrentSlideIdx() : -1;
                const az = Number(data.az) || 0;
                const pol = Number(data.pol) || 0;
                const zoom = Number(data.zoom) || 1;
                const mods = {
                    5: window.Mod00MonitoreoReal,
                    6: window.Mod01CercoReal,
                    7: window.Mod02FresadoraReal,
                    8: window.Mod03CapasVialesReal,
                    9: window.Mod04AsfaltadoReal
                };
                if (mods[idx] && typeof mods[idx].orbitBy === 'function') {
                    mods[idx].orbitBy(az, pol, zoom);
                } else if (idx === 10) {
                    const ifr = document.getElementById('contingencias-iframe');
                    if (ifr && ifr.contentWindow) {
                        ifr.contentWindow.postMessage({ type: 'pma_remote', action: 'orbit', az, pol, zoom }, '*');
                    }
                }
                break;
            }
            case 'cam_reset': {
                const idx = typeof window.getCurrentSlideIdx === 'function' ? window.getCurrentSlideIdx() : -1;
                if (idx === 5 && typeof window.selectMod00 === 'function') window.selectMod00('all');
                else if (idx === 6 && window.Mod01CercoReal) window.Mod01CercoReal.setCamera('general');
                else if (idx === 7 && window.Mod02FresadoraReal) window.Mod02FresadoraReal.setCamera('convoy');
                else if (idx === 8 && window.Mod03CapasVialesReal) window.Mod03CapasVialesReal.setCamera('general');
                else if (idx === 9 && window.Mod04AsfaltadoReal) window.Mod04AsfaltadoReal.setCamera('general');
                else if (idx === 10) {
                    const ifr = document.getElementById('contingencias-iframe');
                    if (ifr && ifr.contentWindow) {
                        ifr.contentWindow.postMessage({ type: 'pma_remote', action: 'cam', val: 'general' }, '*');
                    }
                }
                break;
            }
        }
    }

    function connectStream() {
        if (es) { es.close(); es = null; }
        // ?since=now evita ejecutar comandos viejos al reconectar
        es = new EventSource(`https://ntfy.sh/${roomId}-cmd/sse`);
        es.onmessage = (ev) => {
            try {
                const envelope = JSON.parse(ev.data);
                if (envelope && envelope.event === 'message' && envelope.message) {
                    const payload = JSON.parse(envelope.message);
                    handleCommand(payload);
                }
            } catch (e) {}
        };
    }

    function init() {
        roomId = sessionStorage.getItem('pma_remote_room') || generateRoomId();
        sessionStorage.setItem('pma_remote_room', roomId);
        renderQR();
        connectStream();
    }

    function resetRoom() {
        roomId = generateRoomId();
        sessionStorage.setItem('pma_remote_room', roomId);
        setConnectedUI(false);
        renderQR();
        connectStream();
    }

    function openModal() {
        const m = document.getElementById('remote-qr-modal');
        if (m) m.classList.add('is-open');
        renderQR();
    }

    function closeModal() {
        const m = document.getElementById('remote-qr-modal');
        if (m) m.classList.remove('is-open');
    }

    return { init, openModal, closeModal, resetRoom, publishState };
})();
