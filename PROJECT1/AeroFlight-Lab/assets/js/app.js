// --- DATA PANDUAN TUTORIAL (WIZARD INTERAKTIF) ---
const tutorialSteps = [
  {
    title: 'Peta Progres',
    text: 'Menampilkan tahapan alur pembelajaran dari Gaya & Sikap hingga Analisis & Evaluasi.',
    icon: '🗺️'
  },
  {
    title: 'Sudut Kamera',
    text: 'Mengubah sudut pandang kamera 3D ke pesawat (Kanan, Kiri, Depan, Belakang, dll).',
    icon: '🎥'
  },
  {
    title: 'Preset Cepat',
    text: 'Mengatur skenario terbang secara instan (Takeoff, Cruise, Landing, atau Uji Stall).',
    icon: '⚡'
  },
  {
    title: 'Airspeed (Kecepatan Udara)',
    text: 'Mengatur kecepatan udara yang mengalir melintasi pesawat dalam satuan knot.',
    icon: '💨'
  },
  {
    title: 'Angle of Attack (AoA)',
    text: 'Mengatur sudut serang sayap terhadap arah datangnya aliran udara.',
    icon: '📐'
  },
  {
    title: 'Altitude / Atmosfer ISA',
    text: 'Mengatur ketinggian terbang untuk menguji perubahan kerapatan udara.',
    icon: '🏔️'
  },
  {
    title: 'Defleksi Kendali Utama',
    text: 'Mengatur pergerakan bidang kendali utama seperti Elevator, Aileron, Rudder, atau Flap.',
    icon: '🎮'
  },
  {
    title: 'Analisis Aerodinamika',
    text: 'Menampilkan kalkulasi real-time gaya Lift, Drag, Massa Jenis, dan Kurva CL vs AoA.',
    icon: '📊'
  },
  {
    title: 'Simpan Laporan Digital',
    text: 'Menyimpan dan mendownload hasil rangkuman analisis dari simulasi yang dilakukan.',
    icon: '💾'
  }
];

let currentTourStep = 0;

// --- FUNGSI UTAMA TOUR ---
function startInteractiveTour() {
  currentTourStep = 0;
  showTourModal();
}

function showTourModal() {
  // Hapus modal lama jika sudah ada
  let existing = document.getElementById('bulletproof-tour-modal');
  if (existing) existing.remove();

  const step = tutorialSteps[currentTourStep];

  // Buat elemen modal secara dinamis langsung dari JS (Dijamin muncul di tengah layar)
  const modalHtml = `
    <div id="bulletproof-tour-modal" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.7); backdrop-filter: blur(4px); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 20px;">
      <div style="background: #ffffff; width: 100%; max-width: 420px; border-radius: 16px; padding: 24px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3); font-family: inherit;">
        
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <span style="font-size: 11px; font-weight: 700; background: #e0f2fe; color: #0284c7; padding: 4px 10px; border-radius: 20px;">
            Langkah ${currentTourStep + 1} dari ${tutorialSteps.length}
          </span>
          <button onclick="window.endTour()" style="background: none; border: none; font-size: 20px; cursor: pointer; color: #94a3b8; line-height: 1;">&times;</button>
        </div>

        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 42px; margin-bottom: 10px;">${step.icon}</div>
          <h4 style="font-size: 18px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">${step.title}</h4>
          <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0;">${step.text}</p>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 16px;">
          <button onclick="window.prevTourStep()" ${currentTourStep === 0 ? 'disabled style="opacity: 0.3; cursor: not-allowed;"' : ''} style="background: #f1f5f9; color: #475569; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 13px; cursor: pointer;">
            Sebelumnya
          </button>
          
          <div style="display: flex; gap: 6px;">
            <button onclick="window.endTour()" style="background: transparent; color: #94a3b8; border: none; padding: 8px 12px; font-weight: 600; font-size: 13px; cursor: pointer;">
              Lewati
            </button>
            <button onclick="window.nextTourStep()" style="background: #0284c7; color: white; border: none; padding: 8px 20px; border-radius: 8px; font-weight: 600; font-size: 13px; cursor: pointer;">
              ${currentTourStep === tutorialSteps.length - 1 ? 'Selesai' : 'Selanjutnya'}
            </button>
          </div>
        </div>

      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function nextTourStep() {
  if (currentTourStep < tutorialSteps.length - 1) {
    currentTourStep++;
    showTourModal();
  } else {
    endTour();
  }
}

function prevTourStep() {
  if (currentTourStep > 0) {
    currentTourStep--;
    showTourModal();
  }
}

function endTour() {
  let existing = document.getElementById('bulletproof-tour-modal');
  if (existing) existing.remove();
}

// Daftarkan ke window agar bisa dipanggil HTML/onclick
window.startInteractiveTour = startInteractiveTour;
window.nextTourStep = nextTourStep;
window.prevTourStep = prevTourStep;
window.endTour = endTour;

// Script untuk menangani tombol Simpan Laporan Digital menjadi PDF
document.addEventListener('DOMContentLoaded', function() {
  const btnExport = document.getElementById('btnExportReport');
  
  if (btnExport) {
    btnExport.addEventListener('click', function() {
      try {
        const jsPDFLib = window.jspdf ? window.jspdf.jsPDF : window.jsPDF;
        
        if (!jsPDFLib) {
          alert('Gagal: Library jsPDF belum termuat dengan sempurna.');
          return;
        }

        const doc = new jsPDFLib();

        // Ambil data metrik dari elemen HTML dengan aman
        const lift = document.getElementById('metricLift')?.innerText || '0 kN';
        const drag = document.getElementById('metricDrag')?.innerText || '0 kN';
        const density = document.getElementById('metricDensity')?.innerText || '1.225 kg/m3';
        const status = document.getElementById('metricStatus')?.innerText || 'Terkendali';
        const airspeedAoa = document.getElementById('airspeedAoaVal')?.innerText || 'Speed: 50 m/s | AoA: 4°';
        const liftRatio = document.getElementById('liftRatioVal')?.innerText || '1.0';
        const attitude = document.getElementById('attitudeVal')?.innerText || 'Roll: 0° | Pitch: 4° | Yaw: 0°';

        // --- HEADER LAPORAN (Keren & Profesional) ---
        // Kotak Header Biru Gelap
        doc.setFillColor(15, 23, 42); // Warna Indigo Gelap ala Dusk Flight Deck
        doc.rect(0, 0, 210, 35, 'F');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text("AEROFLIGHT LAB", 14, 18);

        doc.setFontSize(10);
        doc.setTextColor(56, 189, 248); // Cyan Accent
        doc.text("LAPORAN DIGITAL ANALISIS PENERBANGAN (TPU 7)", 14, 26);

        // --- KONTEN UTAMA ---
        let yPos = 48;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(30, 27, 75);
        doc.text("Ringkasan Parameter Simulasi:", 14, yPos);

        yPos += 8;
        doc.setLineWidth(0.4);
        doc.setDrawColor(99, 102, 241);
        doc.line(14, yPos, 196, yPos);

        // Fungsi Pembuat Baris Tabel Rapi
        yPos += 10;
        const addRowClean = (label, value) => {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(10);
          doc.setTextColor(70, 70, 70);
          doc.text(`- ${label}`, 16, yPos);

          doc.setFont("helvetica", "bold");
          doc.setFontSize(10);
          doc.setTextColor(15, 23, 42);
          // Bersihkan teks dari simbol aneh jika ada
          let cleanVal = value.replace(/[^\x20-\x7E]/g, ''); 
          if (!cleanVal) cleanVal = value; // Fallback
          doc.text(cleanVal, 95, yPos);

          yPos += 9;
        };

        addRowClean("Kecepatan & Sudut Serang (Airspeed/AoA)", airspeedAoa);
        addRowClean("Rasio Lift / Weight", liftRatio);
        addRowClean("Sikap Sumbu Pesawat (Attitude)", attitude);
        addRowClean("Gaya Angkat (Lift)", lift);
        addRowClean("Gaya Hambat (Drag)", drag);
        addRowClean("Massa Jenis Udara (Density / rho)", density.replace('kg/m³', 'kg/m3'));
        addRowClean("Status Kestabilan Sistem", status);

        // --- FOOTER ---
        yPos += 10;
        doc.setLineWidth(0.2);
        doc.setDrawColor(200, 200, 200);
        doc.line(14, yPos, 196, yPos);

        yPos += 8;
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8.5);
        doc.setTextColor(120, 120, 120);
        doc.text("Dokumen ini digenerate secara otomatis oleh AeroFlight Lab SPA Offline Ready.", 14, yPos);
        
        yPos += 5;
        doc.text(`Waktu Cetak: ${new Date().toLocaleString('id-ID')}`, 14, yPos);

        // Unduh File PDF
        doc.save("Laporan_AeroFlight_Lab.pdf");

      } catch (error) {
        console.error("Detail Error PDF:", error);
        alert("Terjadi kesalahan saat mengunduh laporan PDF: " + error.message);
      }
    });
  }
});