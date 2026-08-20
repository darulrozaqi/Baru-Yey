// assets/js/simulation.js - Continuous Gaussian Airflow & Multi-Camera View Simulation

document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("simulationCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const clCanvas = document.getElementById("clCurveCanvas");
  const clCtx = clCanvas ? clCanvas.getContext("2d") : null;

  // =========================================================
  // 1. WEB AUDIO API SYNTHESIZER
  // =========================================================
  let audioCtx = null;
  let audioStarted = false;
  let audioEnabled = true;
  let engineOsc, engineFilter, engineGain;
  let stallOsc, stallGain;
  let noiseBuffer = null;

  function ensureAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function getNoiseBuffer() {
    const ctx = ensureAudioCtx();
    if (noiseBuffer) return noiseBuffer;
    const len = ctx.sampleRate * 0.4;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  function playPopSound() {
    if (!audioEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.06);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    } catch (e) { console.log("Audio not supported", e); }
  }

  function playWhooshSound() {
    if (!audioEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(2400, ctx.currentTime);
      bp.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.32);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      src.stop(ctx.currentTime + 0.33);
    } catch (e) { console.log("Audio not supported", e); }
  }

  function playConfirmChime() {
    if (!audioEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      const now = ctx.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const t = now + i * 0.09;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.22, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    } catch (e) { console.log("Audio not supported", e); }
  }

  function playSuccessSound() {
    if (!audioEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = now + i * 0.1;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.25, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.44);
      });
    } catch (e) { console.log("Audio not supported", e); }
  }

  function startEngineAudio() {
    if (audioStarted) return;
    try {
      audioCtx = ensureAudioCtx();

      engineOsc = audioCtx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineFilter = audioCtx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 500;
      engineGain = audioCtx.createGain();
      engineGain.gain.value = 0;

      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      engineOsc.start();

      stallOsc = audioCtx.createOscillator();
      stallOsc.type = 'square';
      stallOsc.frequency.value = 440;
      stallGain = audioCtx.createGain();
      stallGain.gain.value = 0;

      stallOsc.connect(stallGain);
      stallGain.connect(audioCtx.destination);
      stallOsc.start();

      audioStarted = true;
    } catch (e) { console.log("Audio engine not supported", e); }
  }

  function updateEngineAudio(speed, isStall) {
    if (!audioStarted || !engineGain || !audioCtx) return;
    const now = audioCtx.currentTime;

    const targetFreq = 90 + speed * 1.3;
    engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.15);
    engineFilter.frequency.setTargetAtTime(350 + speed * 4, now, 0.2);

    const baseVol = audioEnabled ? Math.min(0.14, 0.015 + speed * 0.0008) : 0;
    engineGain.gain.setTargetAtTime(baseVol, now, 0.25);

    if (isStall && audioEnabled) {
      const pulse = Math.sin(now * Math.PI * 6) > 0 ? 0.13 : 0;
      stallGain.gain.setTargetAtTime(pulse, now, 0.015);
    } else {
      stallGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  document.addEventListener('pointerdown', startEngineAudio, { once: true });

  function spawnRipple(e, el) {
    try {
      const rect = el.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ripple-effect';
      const size = Math.max(rect.width, rect.height) * 1.6;
      const clientX = (e.clientX ?? (rect.left + rect.width / 2));
      const clientY = (e.clientY ?? (rect.top + rect.height / 2));
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (clientY - rect.top - size / 2) + 'px';
      el.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
      setTimeout(() => ripple.remove(), 700);
    } catch (e) { /* no-op */ }
  }

  const interactableElements = document.querySelectorAll('button, input[type="range"], select, .progress-item');
  interactableElements.forEach(element => {
    const isRippleTarget = element.tagName === 'BUTTON' || element.classList.contains('progress-item');
    if (isRippleTarget) element.addEventListener('pointerdown', (e) => spawnRipple(e, element));

    if (element.classList.contains('cam-btn')) {
      element.addEventListener('click', () => playWhooshSound());
    } else if (element.classList.contains('btn-preset')) {
      element.addEventListener('click', () => playConfirmChime());
    } else if (element.id === 'btnExportReport') {
      element.addEventListener('click', () => playSuccessSound());
    } else {
      element.addEventListener('click', () => playPopSound());
      if (element.tagName === 'INPUT') element.addEventListener('input', () => playPopSound());
    }
  });

  // =========================================================
  // AUDIO TOGGLE & FLOATING TUTORIAL BUTTON SETUP
  // =========================================================
  const audioToggleBtn = document.createElement('button');
  audioToggleBtn.textContent = '🔊';
  audioToggleBtn.title = 'Aktifkan / Matikan Suara Simulasi';
  audioToggleBtn.className = 'audio-toggle-btn';
  document.body.appendChild(audioToggleBtn);

  audioToggleBtn.addEventListener('pointerdown', (e) => spawnRipple(e, audioToggleBtn));
  audioToggleBtn.addEventListener('click', () => {
    audioEnabled = !audioEnabled;
    audioToggleBtn.textContent = audioEnabled ? '🔊' : '🔇';
    audioToggleBtn.classList.toggle('muted', !audioEnabled);
    startEngineAudio();
    if (audioEnabled) playPopSound();
  });

  // Floating Tutorial Button & Modal
  const tutorialToggleBtn = document.createElement('button');
  tutorialToggleBtn.textContent = '📖';
  tutorialToggleBtn.title = 'Buka Panduan / Tutorial Simulasi';
  tutorialToggleBtn.className = 'tutorial-toggle-btn';
  document.body.appendChild(tutorialToggleBtn);

  // Inject CSS styling for floating buttons dynamically
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .tutorial-toggle-btn {
      position: fixed;
      bottom: 24px;
      left: 24px;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0d9488, #2dd4bf);
      color: white;
      border: none;
      font-size: 1.3rem;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(13, 148, 136, 0.4);
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .tutorial-toggle-btn:hover {
      transform: scale(1.08);
      box-shadow: 0 6px 20px rgba(13, 148, 136, 0.6);
    }
    .audio-toggle-btn {
      bottom: 82px !important;
    }
    .sim-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.8);
      backdrop-filter: blur(6px);
      z-index: 100000;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease;
    }
    .sim-modal-overlay.show {
      opacity: 1;
      pointer-events: auto;
    }
    .sim-modal-content {
      background: #1e1b4b;
      border: 1px solid rgba(124, 58, 237, 0.4);
      width: 90%;
      max-width: 600px;
      border-radius: 16px;
      padding: 28px;
      color: #f8fafc;
      box-shadow: 0 20px 40px rgba(0,0,0,0.6);
      transform: translateY(20px);
      transition: transform 0.25s ease;
      max-height: 85vh;
      overflow-y: auto;
    }
    .sim-modal-overlay.show .sim-modal-content {
      transform: translateY(0);
    }
  `;
  document.head.appendChild(styleEl);

  // Create Tutorial Modal Element
  const modalOverlay = document.createElement('div');
  modalOverlay.className = 'sim-modal-overlay';
  modalOverlay.innerHTML = `
    <div class="sim-modal-content">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h4 class="text-teal-400 fw-bold m-0">📖 Panduan AeroFlight Lab</h4>
        <button class="btn btn-sm btn-outline-light rounded-circle closeModalBtn" style="width: 32px; height: 32px;">✕</button>
      </div>
      <hr class="border-secondary mb-3">
      <div class="text-white-50" style="font-size: 0.92rem; line-height: 1.6;">
        <p class="text-white mb-2">Selamat datang di simulator Aerodinamika TMR TPU 7! Berikut cara menggunakan fitur simulasi:</p>
        <ul class="ps-3 mb-3">
          <li class="mb-2"><strong>Kontrol Kecepatan & AoA:</strong> Atur slider Airspeed dan Angle of Attack (AoA), atau langsung <em>klik & seret (drag) ke atas/bawah</em> pada area kanvas utama untuk mengubah sudut serang pesawat secara instan.</li>
          <li class="mb-2"><strong>Sudut Kamera Interaktif:</strong> Gunakan tombol kamera (Kanan, Kiri, Depan, Belakang, Atas, Bawah) untuk melihat visualisasi aliran udara (Prinsip Bernoulli & Vortex) dari berbagai sisi. Catatan: Awan bergerak dari kanan ke kiri pada sudut pandang Kanan, Atas, dan Bawah.</li>
          <li class="mb-2"><strong>Indikator & Peringatan Stall:</strong> Perhatikan rasio Lift terhadap Berat. Jika AoA melebihi $15^\circ$ atau kurang dari $-12^\circ$, indikator akan memicu peringatan <em>Stall Warning</em> disertai suara alarm.</li>
          <li class="mb-2"><strong>Laporan PDF:</strong> Selesaikan langkah-langkah di panel navigasi langkah, lalu klik tombol <strong>"Ekspor Laporan PDF"</strong> untuk mengunduh laporan ringkasan analisis Anda.</li>
        </ul>
      </div>
      <div class="text-end mt-4">
        <button class="btn btn-teal px-4 fw-bold closeModalBtn" style="background: #0d9488; color: white; border-radius: 999px;">Mengerti & Lanjutkan</button>
      </div>
    </div>
  `;
  document.body.appendChild(modalOverlay);

  function openTutorialModal() {
    playConfirmChime();
    modalOverlay.classList.add('show');
  }

  function closeTutorialModal() {
    playPopSound();
    modalOverlay.classList.remove('show');
  }

  tutorialToggleBtn.addEventListener('pointerdown', (e) => spawnRipple(e, tutorialToggleBtn));
  tutorialToggleBtn.addEventListener('click', openTutorialModal);

  modalOverlay.querySelectorAll('.closeModalBtn').forEach(btn => {
    btn.addEventListener('click', closeTutorialModal);
  });
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeTutorialModal();
  });

  document.querySelectorAll('.card').forEach((card, i) => {
    card.style.animation = `fadeInUp 0.5s ease ${i * 0.08}s both`;
  });

  // =========================================================
  // 2. KONTROL SIMULASI & ELEMENT BINDING
  // =========================================================
  const speedInput = document.getElementById("speedControl");
  const aoaInput = document.getElementById("aoaControl");
  const altInput = document.getElementById("altitudeControl");
  const controlSelect = document.getElementById("controlSurfaceSelect");

  const btnTakeoff = document.getElementById("btnTakeoff");
  const btnCruise = document.getElementById("btnCruise");
  const btnLanding = document.getElementById("btnLanding");
  const btnStall = document.getElementById("btnStall");
  const btnExportReport = document.getElementById("btnExportReport");

  const liftRatioVal = document.getElementById("liftRatioVal");
  const airspeedAoaVal = document.getElementById("airspeedAoaVal");
  const attitudeVal = document.getElementById("attitudeVal");
  const metricLift = document.getElementById("metricLift");
  const metricDrag = document.getElementById("metricDrag");
  const metricDensity = document.getElementById("metricDensity");
  const metricStatus = document.getElementById("metricStatus");

  function setPreset(speed, aoa, alt, control) {
    if (speedInput) speedInput.value = speed;
    if (aoaInput) aoaInput.value = aoa;
    if (altInput) altInput.value = alt;
    if (controlSelect) controlSelect.value = control;
  }

  if (btnTakeoff) btnTakeoff.addEventListener("click", () => setPreset(85, 10, 400, "flap"));
  if (btnCruise) btnCruise.addEventListener("click", () => setPreset(180, 2, 5000, "none"));
  if (btnLanding) btnLanding.addEventListener("click", () => setPreset(55, 7, 150, "flap"));
  if (btnStall) btnStall.addEventListener("click", () => setPreset(35, 17, 3500, "elevator"));

  let isDraggingAoa = false;
  let dragStartY = 0;
  let dragStartAoa = 0;

  canvas.addEventListener("pointerdown", (e) => {
    isDraggingAoa = true;
    canvas.style.cursor = "grabbing";
    dragStartY = e.clientY;
    dragStartAoa = parseFloat(aoaInput.value);
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDraggingAoa) return;
    const deltaY = dragStartY - e.clientY;
    const deltaAoa = deltaY * 0.15;
    let newAoa = dragStartAoa + deltaAoa;
    const min = parseFloat(aoaInput.min);
    const max = parseFloat(aoaInput.max);
    newAoa = Math.max(min, Math.min(max, newAoa));
    aoaInput.value = Math.round(newAoa);
  });

  canvas.addEventListener("pointerup", () => {
    isDraggingAoa = false;
    canvas.style.cursor = "grab";
  });
  canvas.addEventListener("pointerleave", () => {
    isDraggingAoa = false;
    canvas.style.cursor = "grab";
  });

  let cameraView = "kanan";
  const camButtons = document.querySelectorAll(".cam-btn");
  camButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      cameraView = btn.dataset.view;
      camButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  const progressItems = Array.from(document.querySelectorAll(".progress-item"));
  const btnPrevStep = document.querySelector(".btn-nav-prev");
  const btnNextStep = document.querySelector(".btn-action-next");
  const eduLogFirstItem = document.querySelector(".ps-3.mb-0.text-white-50 li:first-child");

  let currentStepIndex = Math.max(0, progressItems.findIndex((item) => item.classList.contains("active")));

  function showStepToast(text) {
    const toast = document.createElement("div");
    toast.textContent = text;
    toast.style.cssText = [
      "position:fixed", "top:14px", "left:50%",
      "transform:translateX(-50%) translateY(-16px)",
      "background:linear-gradient(135deg,#0d9488,#2dd4bf)",
      "color:#fff", "font-weight:700", "font-size:0.9rem",
      "padding:10px 20px", "border-radius:999px",
      "box-shadow:0 8px 24px rgba(13,148,136,0.45)", "z-index:99999",
      "opacity:0", "transition:opacity .25s ease, transform .25s ease",
      "pointer-events:none"
    ].join(";");
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateX(-50%) translateY(0)";
    });
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(-50%) translateY(-16px)";
      setTimeout(() => toast.remove(), 300);
    }, 1500);
  }

  function renderStepState() {
    progressItems.forEach((item, i) => {
      item.classList.toggle("active", i === currentStepIndex);
      item.classList.toggle("bg-light", i === currentStepIndex);
    });

    if (btnPrevStep) btnPrevStep.disabled = currentStepIndex === 0;
    if (btnNextStep) {
      const isLastStep = currentStepIndex === progressItems.length - 1;
      btnNextStep.disabled = isLastStep;
      btnNextStep.innerHTML = isLastStep ? "✅ Selesai" : "Langkah Berikutnya ➡️";
    }

    if (eduLogFirstItem) {
      const stepNumber = String(currentStepIndex + 1).padStart(2, "0");
      const stepTitle = progressItems[currentStepIndex]?.querySelector("strong")?.textContent || "";
      eduLogFirstItem.textContent = `Navigasi pindah ke Langkah ${stepNumber}: ${stepTitle}.`;
    }
  }

  function goToStep(index) {
    const clamped = Math.min(progressItems.length - 1, Math.max(0, index));
    const changed = clamped !== currentStepIndex;
    currentStepIndex = clamped;
    renderStepState();
    if (changed) {
      const stepNumber = String(currentStepIndex + 1).padStart(2, "0");
      const stepTitle = progressItems[currentStepIndex]?.querySelector("strong")?.textContent || "";
      showStepToast(`➡️ Langkah ${stepNumber}: ${stepTitle}`);
    }
  }

  if (btnNextStep) {
    btnNextStep.addEventListener("click", (e) => {
      e.preventDefault();
      goToStep(currentStepIndex + 1);
    });
  }
  if (btnPrevStep) {
    btnPrevStep.addEventListener("click", (e) => {
      e.preventDefault();
      goToStep(currentStepIndex - 1);
    });
  }
  progressItems.forEach((item, i) => {
    item.addEventListener("click", () => goToStep(i));
  });

  renderStepState();

  if (btnExportReport) {
    btnExportReport.addEventListener("click", () => {
      const speed = parseFloat(speedInput.value);
      const aoa = parseFloat(aoaInput.value);
      const alt = parseFloat(altInput.value);
      const controlText = controlSelect.options[controlSelect.selectedIndex].text;
      const physics = calculatePhysics(speed, aoa, alt);
      const now = new Date();
      const waktu = now.toLocaleString("id-ID");
      generatePdfReport(speed, aoa, alt, controlText, physics, waktu);
    });
  }

  function generatePdfReport(speed, aoa, alt, controlText, physics, waktu) {
    if (!window.jspdf) {
      alert("Library PDF belum termuat. Cek koneksi internet lalu coba lagi.");
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });

    doc.setFillColor(30, 27, 75);
    doc.rect(0, 0, 210, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("AeroFlight Lab", 15, 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Laporan Digital Analisis Aerodinamika - TMR TPU 7", 15, 22);
    doc.setFontSize(9);
    doc.text(`Waktu: ${waktu}`, 15, 27);

    let y = 42;
    doc.setTextColor(30, 27, 75);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Parameter Simulasi", 15, y);
    y += 3;
    doc.setDrawColor(124, 58, 237);
    doc.setLineWidth(0.5);
    doc.line(15, y, 195, y);
    y += 7;

    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const paramRows = [
      ["Airspeed", `${speed} kt`],
      ["Angle of Attack", `${aoa}\u00B0`],
      ["Altitude", `${alt} ft`],
      ["Defleksi Kendali", controlText]
    ];
    paramRows.forEach(([label, val]) => {
      doc.text(label, 18, y);
      doc.text(":", 65, y);
      doc.text(String(val), 70, y);
      y += 7;
    });

    y += 5;
    doc.setTextColor(30, 27, 75);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Hasil Analisis Aerodinamika", 15, y);
    y += 3;
    doc.line(15, y, 195, y);
    y += 7;

    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "normal");
    const resultRows = [
      ["Gaya Lift", `${physics.lift} kN`],
      ["Gaya Drag", `${physics.drag} kN`],
      ["Massa Jenis (\u03C1)", `${physics.rho} kg/m\u00B3`],
      ["Lift / Weight Ratio", `${physics.ratio}`]
    ];
    resultRows.forEach(([label, val]) => {
      doc.text(label, 18, y);
      doc.text(":", 65, y);
      doc.text(String(val), 70, y);
      y += 7;
    });

    y += 6;
    let statusColor = [22, 163, 74];
    if (physics.statusClass === "status-warning") statusColor = [217, 119, 6];
    if (physics.statusClass === "status-danger") statusColor = [220, 38, 38];

    doc.setFillColor(statusColor[0], statusColor[1], statusColor[2]);
    doc.roundedRect(15, y, 85, 12, 2, 2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text(`Status: ${physics.status}`, 20, y + 8);
    doc.setTextColor(150, 150, 150);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("Dibuat otomatis oleh AeroFlight Lab Simulator - TMR TPU 7", 15, 285);
    doc.save(`AeroFlight_Laporan_${now.getTime()}.pdf`);
  }

  // =========================================================
  // 3. MESIN FISIKA & GRAFIS SIMULASI
  // =========================================================
  const clouds = Array.from({ length: 5 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * (canvas.height * 0.4),
    size: 40 + Math.random() * 60,
    speed: 0.2 + Math.random() * 0.5
  }));

  let streamlineOffset = 0;
  let simTime = 0;

  const radialParticles = Array.from({ length: 46 }, () => ({
    angle: Math.random() * Math.PI * 2,
    radius: Math.random() * 230,
    speedFactor: 0.6 + Math.random() * 0.6
  }));

  function calculateCL(aoa) {
    const clSlope = 0.08;
    const cl0 = 0.25;
    const stallPos = 15;
    const stallNeg = -12;

    if (aoa <= stallPos && aoa >= stallNeg) {
      return clSlope * aoa + cl0;
    }
    if (aoa > stallPos) {
      const clAtStall = clSlope * stallPos + cl0;
      return clAtStall * Math.exp(-(aoa - stallPos) / 6);
    }
    const clAtStall = clSlope * stallNeg + cl0;
    return clAtStall * Math.exp(-(stallNeg - aoa) / 6);
  }

  function calculatePhysics(speed, aoa, alt) {
    const rho = (1.225 * Math.max(0, 10000 - alt) / 10000).toFixed(3);
    const cl = calculateCL(aoa);
    const cd = 0.02 + 0.004 * Math.pow(aoa, 2);
    const dynamicPressure = 0.5 * rho * Math.pow(speed * 0.514, 2);

    const lift = (dynamicPressure * cl * 0.18).toFixed(1);
    const drag = Math.max(0.1, (dynamicPressure * cd * 0.18)).toFixed(1);
    const weight = 12.5; 
    const ratio = (lift / weight).toFixed(2);

    let status = "Terkendali";
    let statusClass = "status-ok";
    let isStall = false;

    if (aoa >= 15 || aoa <= -12) {
      status = "Stall Warning";
      statusClass = "status-danger";
      isStall = true;
    } else if (ratio < 0.65 && speed > 40) {
      status = "Sink Rate";
      statusClass = "status-warning";
    }

    return { rho, lift, drag, ratio, status, statusClass, weight, isStall };
  }

  function updateHUD(speed, aoa, alt, physics) {
    if (airspeedAoaVal) airspeedAoaVal.textContent = `${speed} kt / ${aoa}°`;
    if (attitudeVal) attitudeVal.textContent = `Roll: 0° | Pitch: ${aoa}° | Yaw: 0°`;
    if (liftRatioVal) liftRatioVal.textContent = `${physics.ratio} (${physics.ratio >= 1.0 ? 'Climb' : 'Descent'})`;

    if (metricLift) metricLift.textContent = `${physics.lift} kN`;
    if (metricDrag) metricDrag.textContent = `${physics.drag} kN`;
    if (metricDensity) metricDensity.textContent = `${physics.rho} kg/m³`;
    if (metricStatus) {
      metricStatus.textContent = physics.status;
      const card = metricStatus.closest('.metric-card');
      if (card) card.className = `metric-card ${physics.statusClass}`;
    }
  }

  function drawSkyAndClouds(alt, speed, currentCameraView) {
    const altFactor = Math.min(1, alt / 10000); 
    const lerp = (start, end, factor) => Math.round(start + (end - start) * factor);

    const lightTop = [2, 132, 199];   
    const lightBot = [186, 230, 253]; 
    const darkTop = [10, 25, 47];     
    const darkBot = [30, 58, 138];    

    const rTop = lerp(lightTop[0], darkTop[0], altFactor);
    const gTop = lerp(lightTop[1], darkTop[1], altFactor);
    const bTop = lerp(lightTop[2], darkTop[2], altFactor);

    const rBot = lerp(lightBot[0], darkBot[0], altFactor);
    const gBot = lerp(lightBot[1], darkBot[1], altFactor);
    const bBot = lerp(lightBot[2], darkBot[2], altFactor);

    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGradient.addColorStop(0, `rgb(${rTop}, ${gTop}, ${bTop})`);
    skyGradient.addColorStop(1, `rgb(${rBot}, ${gBot}, ${bBot})`);
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cloudAlpha = Math.max(0, 0.4 - (altFactor * 0.4));
    if (cloudAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${cloudAlpha})`;
      clouds.forEach(c => {
        if (currentCameraView === "kiri") {
          c.x += c.speed * (speed * 0.05);
          if (c.x > canvas.width + 100) c.x = -100;
        } else if (currentCameraView === "kanan" || currentCameraView === "atas" || currentCameraView === "bawah") {
          c.x -= c.speed * (speed * 0.05);
          if (c.x < -100) c.x = canvas.width + 100;
        } else {
          c.y += c.speed * 0.25;
          if (c.y > canvas.height + 100) c.y = -100;
        }

        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
        ctx.arc(c.x + c.size * 0.5, c.y - c.size * 0.2, c.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function drawAirflowBernoulli(speed, aoa, isKiri) {
    const mirror = isKiri ? -1 : 1;
    streamlineOffset += (isKiri ? -1 : 1) * speed * 0.12;

    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 10;
    const numLines = 18;
    const lineSpacing = canvas.height / (numLines + 1);
    const pitchRad = (-aoa * Math.PI) / 180;
    const cosP = Math.cos(pitchRad);
    const sinP = Math.sin(pitchRad);

    const lengthX = 220.0;
    const thicknessY = 45.0;

    ctx.save();
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash([30, 15]);
    ctx.lineDashOffset = streamlineOffset;

    for (let i = 1; i <= numLines; i++) {
      const baseY = i * lineSpacing;
      const points = [];

      for (let x = 0; x <= canvas.width; x += 3) {
        const dx = mirror * (x - cx);
        const dy = baseY - cy;
        const xLocal = dx * cosP + dy * sinP;
        const yLocal = -dx * sinP + dy * cosP;

        let bodyHalfHeight = 0;
        if (Math.abs(xLocal) <= lengthX) {
          const normX = xLocal / lengthX;
          bodyHalfHeight = thicknessY * Math.sqrt(Math.max(0, 1.0 - normX * normX));
        }

        if (xLocal < -80 && xLocal > -200 && yLocal < 0) {
          bodyHalfHeight += 35.0 * Math.exp(-Math.pow((xLocal + 140) / 40.0, 2));
        }

        const safeRadius = bodyHalfHeight + 12.0;
        let displacement = 0;
        if (bodyHalfHeight > 0.5) {
          const absY = Math.abs(yLocal);
          const side = yLocal >= 0 ? 1 : -1;
          const sigma = safeRadius * 0.8; 
          displacement = side * safeRadius * Math.exp(-Math.pow(absY / sigma, 2));
        }

        let downwash = 0;
        if (xLocal < 0) {
          const aoaRad = (aoa * Math.PI) / 180;
          const dwFactor = Math.exp(-Math.pow(xLocal / 180.0, 2));
          downwash = Math.sin(aoaRad) * 25.0 * dwFactor;
        }

        const finalYLocal = yLocal + displacement + downwash;
        const currentY = cy + xLocal * sinP + finalYLocal * cosP;
        points.push({ x, y: currentY });
      }

      ctx.strokeStyle = baseY < cy ? "rgba(56, 189, 248, 0.75)" : "rgba(249, 115, 22, 0.75)";
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let p = 1; p < points.length - 1; p++) {
        const midX = (points[p].x + points[p + 1].x) / 2;
        const midY = (points[p].y + points[p + 1].y) / 2;
        ctx.quadraticCurveTo(points[p].x, points[p].y, midX, midY);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAirflowTopBottom(speed, aoa, isBottom) {
    streamlineOffset += speed * 0.12;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 10;
    const numLines = 14;
    const lineSpacing = canvas.height / (numLines + 1);
    const lengthX = 170.0;
    const thicknessY = 24.0;

    ctx.save();
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash([30, 15]);
    ctx.lineDashOffset = streamlineOffset;

    for (let i = 1; i <= numLines; i++) {
      const baseY = i * lineSpacing;
      const points = [];

      for (let x = 0; x <= canvas.width; x += 3) {
        const dx = x - cx;
        const dy = baseY - cy;

        let bodyHalfHeight = 0;
        if (Math.abs(dx) <= lengthX) {
          const normX = dx / lengthX;
          bodyHalfHeight = thicknessY * Math.sqrt(Math.max(0, 1.0 - normX * normX));
        }

        const safeRadius = bodyHalfHeight + 10.0;
        let displacement = 0;
        if (bodyHalfHeight > 0.5) {
          const absY = Math.abs(dy);
          const side = dy >= 0 ? 1 : -1;
          const sigma = safeRadius * 0.8;
          displacement = side * safeRadius * Math.exp(-Math.pow(absY / sigma, 2));
        }

        let vortex = 0;
        if (dx < -20) {
          const vFactor = Math.exp(-Math.pow(dx / 220.0, 2));
          vortex = (aoa / 20) * 16.0 * vFactor * (isBottom ? -1 : 1);
        }

        points.push({ x, y: baseY + displacement + vortex });
      }

      ctx.strokeStyle = baseY < cy ? "rgba(56, 189, 248, 0.7)" : "rgba(249, 115, 22, 0.7)";
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let p = 1; p < points.length - 1; p++) {
        const midX = (points[p].x + points[p + 1].x) / 2;
        const midY = (points[p].y + points[p + 1].y) / 2;
        ctx.quadraticCurveTo(points[p].x, points[p].y, midX, midY);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAirflowFrontRear(speed, aoa, isRear) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 10;
    const dir = isRear ? -1 : 1; 
    const velocity = 1.2 + speed * 0.16;
    const aoaBias = (aoa / 20) * 0.35;

    ctx.save();
    radialParticles.forEach((p) => {
      p.radius += dir * velocity * p.speedFactor;
      if (dir > 0 && p.radius > 240) p.radius = 15 + Math.random() * 20;
      if (dir < 0 && p.radius < 15) p.radius = 220 + Math.random() * 20;

      const angle = p.angle + aoaBias * Math.sin(p.angle);
      const x = cx + Math.cos(angle) * p.radius;
      const y = cy + Math.sin(angle) * p.radius * 0.6;

      const alpha = Math.min(1, p.radius / 220) * 0.85;
      const len = 6 + speed * 0.08;
      const dx = Math.cos(angle) * len * dir;
      const dy = Math.sin(angle) * len * 0.6 * dir;

      ctx.strokeStyle = y < cy ? `rgba(56, 189, 248, ${alpha})` : `rgba(249, 115, 22, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - dx, y - dy);
      ctx.stroke();
    });
    ctx.restore();
  }

  // =========================================================
  // FUNGSI MENGGAMBAR PESAWAT & MESIN KHUSUS TIAP KAMERA
  // =========================================================

  function getControlAnim(control, aoa) {
    const wobble = Math.sin(simTime * 1.6);
    return {
      elevatorDeflect: Math.max(-22, Math.min(22, -aoa * 1.1)),
      aileronDeflect: control === "aileron" ? 16 + wobble * 4 : 0,
      rudderDeflect: control === "rudder" ? 14 + wobble * 5 : 0,
      flapExtend: control === "flap" ? 1 : 0,
      rollVisual: control === "aileron" ? (12 + wobble * 6) : 0,
      yawVisual: control === "rudder" ? (wobble * 8) : 0
    };
  }

  function drawEngineNacelle(x, y, speed, isStall) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "#475569";
    ctx.fillRect(-4, -22, 8, 22);

    const bodyGrad = ctx.createLinearGradient(0, -16, 0, 16);
    bodyGrad.addColorStop(0, "#f1f5f9");
    bodyGrad.addColorStop(0.5, "#94a3b8");
    bodyGrad.addColorStop(1, "#475569");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(30, 0, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    const fanSpin = (simTime * speed * 4) % (Math.PI * 2);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.8)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const a = fanSpin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(30 + Math.cos(a) * 6, Math.sin(a) * 12);
      ctx.stroke();
    }

    if (speed > 15) {
      const glowLen = 18 + speed * 0.35;
      const exGrad = ctx.createLinearGradient(-34, 0, -34 - glowLen, 0);
      exGrad.addColorStop(0, "rgba(56, 189, 248, 0.85)");
      exGrad.addColorStop(0.55, "rgba(129, 140, 248, 0.5)");
      exGrad.addColorStop(1, "rgba(129, 140, 248, 0)");
      ctx.fillStyle = exGrad;
      ctx.beginPath();
      ctx.ellipse(-34 - glowLen * 0.35, 0, glowLen * 0.55, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(-32, 0, 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFrontEngineNacelle(x, y, speed, isStall) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "#475569";
    ctx.fillRect(-6, -18, 12, 18);

    const casingGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 22);
    casingGrad.addColorStop(0, "#cbd5e1");
    casingGrad.addColorStop(0.7, "#64748b");
    casingGrad.addColorStop(1, "#334155");
    ctx.fillStyle = casingGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    const fanSpin = (simTime * speed * 5) % (Math.PI * 2);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = fanSpin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }

    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawRearEngineNacelle(x, y, speed, isStall) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "#475569";
    ctx.fillRect(-6, -18, 12, 18);

    const casingGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 22);
    casingGrad.addColorStop(0, "#94a3b8");
    casingGrad.addColorStop(0.7, "#475569");
    casingGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = casingGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    if (speed > 10) {
      const glowRadius = 8 + (speed * 0.08) + Math.sin(simTime * 20) * 2;
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowRadius);
      glow.addColorStop(0, "rgba(224, 242, 254, 0.95)");
      glow.addColorStop(0.5, "rgba(56, 189, 248, 0.8)");
      glow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawLandingGearSide() {
    ctx.save();
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(30, 20); ctx.lineTo(24, 46);
    ctx.moveTo(-70, 18); ctx.lineTo(-76, 44);
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    [[24, 50], [-76, 48]].forEach(([wx, wy]) => {
      ctx.beginPath();
      ctx.ellipse(wx, wy, 8, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawSideView(aoa, control, speed, alt, isStall, isKiri) {
    ctx.save();
    let shakeY = isStall ? (Math.random() - 0.5) * 7 : 0;
    ctx.translate(canvas.width / 2, canvas.height / 2 + 10 + shakeY);
    if (isKiri) ctx.scale(-1, 1); 
    ctx.rotate((-aoa * Math.PI) / 180);

    const anim = getControlAnim(control, aoa);
    const gearDown = speed < 65 && alt < 600;

    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.ellipse(-10, 32, 145, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawEngineNacelle(15, 34, speed, isStall);

    ctx.save();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.moveTo(-118, -4);
    ctx.lineTo(-158, -14);
    ctx.lineTo(-158, -2);
    ctx.lineTo(-120, 4);
    ctx.closePath();
    ctx.fill();

    ctx.translate(-155, -8);
    ctx.rotate((anim.elevatorDeflect * Math.PI) / 180);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(-16, -3, 16, 6);
    ctx.restore();

    ctx.save();
    const tailGrad = ctx.createLinearGradient(-165, -60, -115, -5);
    tailGrad.addColorStop(0, "#7c3aed");
    tailGrad.addColorStop(0.55, "#64748b");
    tailGrad.addColorStop(1, "#94a3b8");
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-118, -15);
    ctx.lineTo(-149, -60);
    ctx.lineTo(-162, -60);
    ctx.lineTo(-153, -5);
    ctx.fill();

    ctx.translate(-157, -35);
    ctx.rotate((anim.rudderDeflect * Math.PI) / 180);
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-9, -14);
    ctx.lineTo(-7, 12);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    const wingGrad = ctx.createLinearGradient(0, -10, 0, 16);
    wingGrad.addColorStop(0, "#e2e8f0");
    wingGrad.addColorStop(0.5, "#94a3b8");
    wingGrad.addColorStop(1, "#475569");
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(35, -2);
    ctx.lineTo(-28, -9);
    ctx.lineTo(-45, -5);
    ctx.lineTo(-30, 9);
    ctx.lineTo(38, 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(-45, -5);
    ctx.lineTo(-52, -20);
    ctx.lineTo(-47, -18);
    ctx.lineTo(-40, -4);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(-32, 5);
    ctx.rotate((anim.aileronDeflect * Math.PI) / 180);
    ctx.fillStyle = "#334155";
    ctx.fillRect(-14, -2, 14, 4);
    ctx.restore();

    if (anim.flapExtend) {
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.lineTo(14, 9);
      ctx.lineTo(10, 22);
      ctx.lineTo(-8, 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    const bodyGrad = ctx.createLinearGradient(0, -25, 0, 25);
    bodyGrad.addColorStop(0, "#f8fafc");
    bodyGrad.addColorStop(0.42, "#e2e8f0");
    bodyGrad.addColorStop(0.6, "#94a3b8");
    bodyGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 160, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 160, 25, 0, 0, Math.PI * 2);
    ctx.clip();
    const stripeGrad = ctx.createLinearGradient(-160, 0, 150, 0);
    stripeGrad.addColorStop(0, "#7c3aed");
    stripeGrad.addColorStop(0.5, "#06b6d4");
    stripeGrad.addColorStop(1, "#f97316");
    ctx.fillStyle = stripeGrad;
    ctx.fillRect(-160, 9, 320, 4);
    ctx.restore();

    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    for (let wx = -95; wx <= 55; wx += 15) {
      ctx.beginPath();
      ctx.ellipse(wx, -6, 3.6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(71, 85, 105, 0.25)";
    ctx.lineWidth = 1;
    [-100, -50, 0, 50, 100].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(px, -22);
      ctx.lineTo(px, 22);
      ctx.stroke();
    });
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.ellipse(148, 0, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    const glassGrad = ctx.createRadialGradient(95, -18, 2, 105, -14, 42);
    glassGrad.addColorStop(0, "#bae6fd");
    glassGrad.addColorStop(0.5, "#0ea5e9");
    glassGrad.addColorStop(1, "#0369a1");
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(80, -15);
    ctx.quadraticCurveTo(120, -35, 140, -10);
    ctx.lineTo(80, -10);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(86, -16);
    ctx.quadraticCurveTo(112, -30, 132, -13);
    ctx.stroke();
    ctx.restore();

    if (gearDown) drawLandingGearSide();

    ctx.restore();
  }

  function drawFrontView(aoa, control, speed, isStall) {
    ctx.save();
    let shake = isStall ? (Math.random() - 0.5) * 7 : 0;
    let pitchOffset = aoa * 2;
    const anim = getControlAnim(control, aoa);
    ctx.translate(canvas.width / 2 + shake, canvas.height / 2 + 10 + pitchOffset);
    ctx.rotate((anim.rollVisual * Math.PI) / 180);

    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(0, 5, 205, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const wingGrad = ctx.createLinearGradient(0, -6, 0, 10);
    wingGrad.addColorStop(0, "#e2e8f0");
    wingGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.ellipse(0, 5, 200, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#475569";
    [-198, 198].forEach(wx => {
      ctx.beginPath();
      ctx.ellipse(wx, -5, 4, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    drawFrontEngineNacelle(-95, 12, speed, isStall);
    drawFrontEngineNacelle(95, 12, speed, isStall);

    const tailGrad = ctx.createLinearGradient(0, -80, 0, -20);
    tailGrad.addColorStop(0, "#7c3aed");
    tailGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-5, -20);
    ctx.lineTo(0, -80);
    ctx.lineTo(5, -20);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 38);
    bodyGrad.addColorStop(0, "#ffffff");
    bodyGrad.addColorStop(0.55, "#e2e8f0");
    bodyGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.ellipse(0, 6, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, 33, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();

    const glassGrad = ctx.createLinearGradient(0, -22, 0, -2);
    glassGrad.addColorStop(0, "#38bdf8");
    glassGrad.addColorStop(0.6, "#0284c7");
    glassGrad.addColorStop(1, "#0369a1");
    ctx.fillStyle = glassGrad;
    
    ctx.beginPath();
    ctx.moveTo(-22, -10);
    ctx.quadraticCurveTo(-12, -22, -2, -18);
    ctx.lineTo(-2, -5);
    ctx.lineTo(-20, -2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.quadraticCurveTo(12, -22, 2, -18);
    ctx.lineTo(2, -5);
    ctx.lineTo(20, -2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-2, -18, 4, 13);

    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    ctx.lineTo(-8, -17);
    ctx.moveTo(8, -17);
    ctx.lineTo(18, -12);
    ctx.stroke();

    ctx.restore();
  }

  function drawRearView(aoa, control, speed, isStall) {
    ctx.save();
    let shake = isStall ? (Math.random() - 0.5) * 7 : 0;
    let pitchOffset = -aoa * 2;
    const anim = getControlAnim(control, aoa);
    ctx.translate(canvas.width / 2 + shake, canvas.height / 2 + 10 + pitchOffset);
    ctx.rotate((-anim.rollVisual * Math.PI) / 180);

    const wingGrad = ctx.createLinearGradient(0, -6, 0, 10);
    wingGrad.addColorStop(0, "#94a3b8");
    wingGrad.addColorStop(1, "#475569");
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.ellipse(0, 5, 200, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(-130, 6);
    ctx.rotate((anim.aileronDeflect * Math.PI) / 180);
    ctx.fillStyle = "#334155";
    ctx.fillRect(-25, -3, 50, 5);
    ctx.restore();
    ctx.save();
    ctx.translate(130, 6);
    ctx.rotate((-anim.aileronDeflect * Math.PI) / 180);
    ctx.fillStyle = "#334155";
    ctx.fillRect(-25, -3, 50, 5);
    ctx.restore();

    drawRearEngineNacelle(-95, 16, speed, isStall);
    drawRearEngineNacelle(95, 16, speed, isStall);

    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(-5, -20);
    ctx.lineTo(0, -90);
    ctx.lineTo(5, -20);
    ctx.fill();
    ctx.save();
    ctx.translate(0, -25);
    ctx.rotate((anim.rudderDeflect * Math.PI) / 180);
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.ellipse(0, 0, 60, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const bodyGrad = ctx.createRadialGradient(-8, -8, 3, 0, 0, 32);
    bodyGrad.addColorStop(0, "#f1f5f9");
    bodyGrad.addColorStop(1, "#94a3b8");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    if (speed > 20) {
      const radius = 5 + Math.random() * 5 + (speed * 0.05);
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, radius);
      glow.addColorStop(0, "rgba(224, 242, 254, 0.95)");
      glow.addColorStop(1, "rgba(56, 189, 248, 0.15)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawTopView(aoa, control, speed, isStall) {
    ctx.save();
    let shake = isStall ? (Math.random() - 0.5) * 7 : 0;
    const anim = getControlAnim(control, aoa);
    ctx.translate(canvas.width / 2, canvas.height / 2 + 10 + shake);
    ctx.rotate((anim.yawVisual * Math.PI) / 180);

    const wingGrad = ctx.createLinearGradient(-80, 0, 40, 0);
    wingGrad.addColorStop(0, "#64748b");
    wingGrad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(-40, -180);
    ctx.lineTo(-80, -180);
    ctx.lineTo(-60, 0); 
    ctx.lineTo(-80, 180);
    ctx.lineTo(-40, 180);
    ctx.lineTo(40, 0); 
    ctx.fill();

    ctx.fillStyle = "#475569";
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(-80, 178 * side);
      ctx.lineTo(-92, 190 * side);
      ctx.lineTo(-84, 190 * side);
      ctx.lineTo(-72, 178 * side);
      ctx.closePath();
      ctx.fill();
    });

    ctx.save();
    ctx.fillStyle = "#334155";
    ctx.globalAlpha = 0.85;
    const aileronShift = (anim.aileronDeflect / 16) * 6;
    ctx.fillRect(-70, 120, 24, 45 + aileronShift);
    ctx.fillRect(-70, -165 - aileronShift, 24, 45);
    ctx.restore();

    if (anim.flapExtend) {
      ctx.fillStyle = "#f97316";
      ctx.fillRect(-58, 40, 22, 65);
      ctx.fillRect(-58, -105, 22, 65);
    }

    drawEngineNacelle(-6, -95, speed, isStall);
    drawEngineNacelle(-6, 95, speed, isStall);

    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.ellipse(-140, 0, 20, 60, 0, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(-160, 0, 160, 0);
    bodyGrad.addColorStop(0, "#94a3b8");
    bodyGrad.addColorStop(0.5, "#f1f5f9");
    bodyGrad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 160, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 160, 22, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#06b6d4";
    ctx.fillRect(-160, -3, 320, 2.5);
    ctx.restore();

    ctx.fillStyle = "rgba(15, 23, 42, 0.5)";
    for (let wx = -110; wx <= 60; wx += 16) {
      ctx.beginPath();
      ctx.ellipse(wx, 0, 3, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const glassGrad = ctx.createLinearGradient(60, 0, 100, 0);
    glassGrad.addColorStop(0, "#0369a1");
    glassGrad.addColorStop(1, "#7dd3fc");
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.ellipse(80, 0, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBottomView(aoa, control, speed, isStall) {
    ctx.save();
    let shake = isStall ? (Math.random() - 0.5) * 7 : 0;
    const anim = getControlAnim(control, aoa);
    ctx.translate(canvas.width / 2, canvas.height / 2 + 10 + shake);
    ctx.rotate((anim.yawVisual * Math.PI) / 180);

    const wingGrad = ctx.createLinearGradient(-80, 0, 40, 0);
    wingGrad.addColorStop(0, "#334155");
    wingGrad.addColorStop(1, "#94a3b8");
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(-40, -180);
    ctx.lineTo(-80, -180);
    ctx.lineTo(-60, 0);
    ctx.lineTo(-80, 180);
    ctx.lineTo(-40, 180);
    ctx.lineTo(40, 0);
    ctx.fill();

    if (anim.flapExtend) {
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(-58, 40, 22, 65);
      ctx.fillRect(-58, -105, 22, 65);
    }

    drawEngineNacelle(-6, -95, speed, isStall);
    drawEngineNacelle(-6, 95, speed, isStall);

    if (speed < 65) {
      ctx.fillStyle = "#0f172a";
      [[-30, -20], [-30, 20], [40, 0]].forEach(([gx, gy]) => {
        ctx.beginPath();
        ctx.ellipse(gx, gy, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.ellipse(-140, 0, 20, 60, 0, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(-160, 0, 160, 0);
    bodyGrad.addColorStop(0, "#64748b");
    bodyGrad.addColorStop(0.5, "#cbd5e1");
    bodyGrad.addColorStop(1, "#94a3b8");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 160, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCLCurve(aoa) {
    if (!clCtx) return;
    clCtx.clearRect(0, 0, clCanvas.width, clCanvas.height);
    
    clCtx.strokeStyle = "#e2e8f0";
    clCtx.beginPath();
    clCtx.moveTo(0, clCanvas.height/2);
    clCtx.lineTo(clCanvas.width, clCanvas.height/2);
    clCtx.moveTo(clCanvas.width/2, 0);
    clCtx.lineTo(clCanvas.width/2, clCanvas.height);
    clCtx.stroke();

    clCtx.strokeStyle = "#3b82f6";
    clCtx.lineWidth = 2;
    clCtx.beginPath();
    for(let a = -20; a <= 25; a++) {
      let cl = calculateCL(a);
      let x = clCanvas.width/2 + (a * 4);
      let y = clCanvas.height/2 - (cl * 30);
      if(a === -20) clCtx.moveTo(x, y);
      else clCtx.lineTo(x, y);
    }
    clCtx.stroke();

    let currentCL = calculateCL(aoa);
    let px = clCanvas.width/2 + (aoa * 4);
    let py = clCanvas.height/2 - (currentCL * 30);
    clCtx.fillStyle = aoa > 15 || aoa < -12 ? "#ef4444" : "#10b981";
    clCtx.beginPath();
    clCtx.arc(px, py, 5, 0, Math.PI*2);
    clCtx.fill();
  }

  function animate() {
    const speed = parseFloat(speedInput?.value || 0);
    const aoa = parseFloat(aoaInput?.value || 0);
    const alt = parseFloat(altInput?.value || 0);
    const control = controlSelect?.value || "none";

    const physics = calculatePhysics(speed, aoa, alt);
    simTime += 0.016;

    updateEngineAudio(speed, physics.isStall);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawSkyAndClouds(alt, speed, cameraView);

    if (cameraView === "kanan" || cameraView === "kiri") {
      drawAirflowBernoulli(speed, aoa, cameraView === "kiri");
    } else if (cameraView === "atas" || cameraView === "bawah") {
      drawAirflowTopBottom(speed, aoa, cameraView === "bawah");
    } else if (cameraView === "depan" || cameraView === "belakang") {
      drawAirflowFrontRear(speed, aoa, cameraView === "belakang");
    }

    switch(cameraView) {
      case "kanan": drawSideView(aoa, control, speed, alt, physics.isStall, false); break;
      case "kiri": drawSideView(aoa, control, speed, alt, physics.isStall, true); break;
      case "depan": drawFrontView(aoa, control, speed, physics.isStall); break;
      case "belakang": drawRearView(aoa, control, speed, physics.isStall); break;
      case "atas": drawTopView(aoa, control, speed, physics.isStall); break;
      case "bawah": drawBottomView(aoa, control, speed, physics.isStall); break;
    }

    updateHUD(speed, aoa, alt, physics);
    drawCLCurve(aoa);

    requestAnimationFrame(animate);
  }

  animate();
});