import { useState, useEffect, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import Swal from "sweetalert2";
import {
  QrCode,
  Camera,
  CheckCircle2,
  UserCheck,
  RefreshCw,
  ArrowLeft,
  Send,
  ShieldCheck,
  Trophy,
  Users,
  Award,
  Home,
  X,
  Sparkles,
  ChevronRight,
  Calendar,
  FileText,
  ClipboardList,
  FolderOpen,
  History,
  Search,
} from "lucide-react";

const SCRIPT_URL = (import.meta.env.VITE_SCRIPT_URL || "").trim();

function parseTugasAndKelompok(namaKelompok = "") {
  const str = String(namaKelompok);
  const sep = " - ";
  const idx = str.lastIndexOf(sep);
  if (idx !== -1) {
    return {
      tugas: str.slice(0, idx).trim(),
      kelompok: str.slice(idx + sep.length).trim(),
    };
  }
  return { tugas: "Umum", kelompok: str.trim() };
}

function safeNum(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

export default function App() {
  const [menu, setMenu] = useState("home");
  const [isBlurred, setIsBlurred] = useState(false);

  const [daftarKelas, setDaftarKelas] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState("");
  const [loadingData, setLoadingData] = useState(false);

  const [siswaKelas, setSiswaKelas] = useState([]);
  const [allSiswa, setAllSiswa] = useState([]);
  const [nilaiList, setNilaiList] = useState([]);
  const [rankScope, setRankScope] = useState("kelas");
  const [kelompokList, setKelompokList] = useState([]);
  const [nilaiKelompokList, setNilaiKelompokList] = useState([]);

  const [selectedTugasKelompok, setSelectedTugasKelompok] = useState("ALL");
  const [selectedTugasMenuSiswa, setSelectedTugasMenuSiswa] = useState(null);
  const [searchKelompok, setSearchKelompok] = useState("");
  const [activeKelompokModal, setActiveKelompokModal] = useState(null);

  // Riwayat pribadi tanpa login (dari absen terakhir di perangkat ini)
  const [lastSiswa, setLastSiswa] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("siswa_last_profile") || "null");
    } catch {
      return null;
    }
  });
  const [riwayatData, setRiwayatData] = useState(null);

  const [step, setStep] = useState("scan");
  const [qrData, setQrData] = useState(null);
  const [activeUnlockKey, setActiveUnlockKey] = useState("default");
  const [daftarSiswaAbsen, setDaftarSiswaAbsen] = useState([]);
  const [selectedSiswaId, setSelectedSiswaId] = useState("");
  const [loadingSiswa, setLoadingSiswa] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const html5QrRef = useRef(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [fotoBase64, setFotoBase64] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  // Proteksi dasar anti-screenshot, anti-copy & auto-blur
  useEffect(() => {
    const onBlur = () => setIsBlurred(true);
    const onFocus = () => setIsBlurred(false);
    const onVis = () => setIsBlurred(document.hidden);
    const onContext = (e) => e.preventDefault();
    const onKeyDown = (e) => {
      const k = String(e.key || "").toLowerCase();
      if (
        e.key === "PrintScreen" ||
        ((e.ctrlKey || e.metaKey) && ["p", "s", "c", "u"].includes(k)) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && k === "s")
      ) {
        e.preventDefault();
        setIsBlurred(true);
        setTimeout(() => setIsBlurred(false), 1500);
      }
    };

    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("contextmenu", onContext);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("contextmenu", onContext);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    loadKelas();
    return () => {
      stopScanner();
      stopCamera();
    };
  }, []);

  async function loadKelas() {
    try {
      const res = await fetch(`${SCRIPT_URL}?action=get_kelas`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setDaftarKelas(list);
      if (list.length > 0 && !selectedKelas) {
        setSelectedKelas(String(list[0].id_kelas));
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!selectedKelas) return;
    if (menu === "leaderboard") loadLeaderboard();
    if (menu === "kelompok" || menu === "nilai_kelompok") {
      setSelectedTugasKelompok("ALL");
      setSelectedTugasMenuSiswa(null);
      setSearchKelompok("");
      loadKelompokData();
    }
  }, [menu, selectedKelas, rankScope]);

  async function loadRiwayatSaya(profile = lastSiswa) {
    if (!profile?.id_siswa) return;
    setLoadingData(true);
    try {
      const res = await fetch(
        `${SCRIPT_URL}?action=get_riwayat_siswa&id_siswa=${encodeURIComponent(
          profile.id_siswa
        )}&id_kelas=${encodeURIComponent(profile.id_kelas || "")}`
      );
      const data = await res.json();
      setRiwayatData(data);
    } catch {
      setRiwayatData(null);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadLeaderboard() {
    setLoadingData(true);
    try {
      const target = rankScope === "semua" ? "ALL" : selectedKelas;
      const siswaUrl =
        rankScope === "semua"
          ? `${SCRIPT_URL}?action=get_siswa`
          : `${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(selectedKelas)}`;

      const [resNilai, resSiswa] = await Promise.all([
        fetch(`${SCRIPT_URL}?action=get_nilai&id_kelas=${encodeURIComponent(target)}`),
        fetch(siswaUrl),
      ]);
      const [dNilai, dSiswa] = await Promise.all([resNilai.json(), resSiswa.json()]);
      setNilaiList(Array.isArray(dNilai) ? dNilai : []);
      setAllSiswa(Array.isArray(dSiswa) ? dSiswa : []);
    } catch {
      setNilaiList([]);
      setAllSiswa([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadKelompokData() {
    setLoadingData(true);
    try {
      const [resSiswa, resKlp, resNilaiKlp] = await Promise.all([
        fetch(`${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(selectedKelas)}`),
        fetch(`${SCRIPT_URL}?action=get_kelompok&id_kelas=${encodeURIComponent(selectedKelas)}`),
        fetch(`${SCRIPT_URL}?action=get_nilai_kelompok&id_kelas=${encodeURIComponent(selectedKelas)}`),
      ]);
      const [dSiswa, dKlp, dNilaiKlp] = await Promise.all([
        resSiswa.json(),
        resKlp.json(),
        resNilaiKlp.json(),
      ]);
      setSiswaKelas(Array.isArray(dSiswa) ? dSiswa : []);
      const parsedKlp = Array.isArray(dKlp)
        ? dKlp.map((k) => {
            let ids = [];
            try {
              ids = JSON.parse(k.anggota_ids || "[]");
            } catch {
              ids = [];
            }
            return {
              id_kelompok: String(k.id_kelompok),
              nama_kelompok: k.nama_kelompok,
              anggota_ids: Array.isArray(ids) ? ids.map(String) : [],
            };
          })
        : [];
      setKelompokList(parsedKlp);
      setNilaiKelompokList(Array.isArray(dNilaiKlp) ? dNilaiKlp : []);
    } catch {
      setKelompokList([]);
      setNilaiKelompokList([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function startScanner() {
    setScanError("");
    setScanning(true);
    setTimeout(async () => {
      try {
        const el = document.getElementById("qr-reader");
        if (!el) throw new Error("Elemen kamera belum siap, coba lagi.");

        const scanner = new Html5Qrcode("qr-reader");
        html5QrRef.current = scanner;

        try {
          await scanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 220, height: 220 } },
            async (decodedText) => {
              await stopScanner();
              handleQrDecoded(decodedText);
            },
            () => {}
          );
        } catch {
          // Fallback: ambil daftar kamera langsung
          const cameras = await Html5Qrcode.getCameras();
          if (!cameras || cameras.length === 0) {
            throw new Error("Kamera tidak ditemukan di perangkat.");
          }
          await scanner.start(
            cameras[cameras.length - 1].id,
            { fps: 10, qrbox: { width: 220, height: 220 } },
            async (decodedText) => {
              await stopScanner();
              handleQrDecoded(decodedText);
            },
            () => {}
          );
        }
      } catch (err) {
        setScanning(false);
        setScanError(
          `Kamera gagal dibuka: ${err?.message || err || "Pastikan izin kamera aktif."}`
        );
      }
    }, 200);
  }

  async function stopScanner() {
    if (html5QrRef.current) {
      try {
        await html5QrRef.current.stop();
        html5QrRef.current.clear();
      } catch {
        // ignore
      }
      html5QrRef.current = null;
    }
    setScanning(false);
  }

  async function handleQrDecoded(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed.id_kelas || !parsed.session_id || !parsed.token_kode) {
        throw new Error("QR Code tidak valid.");
      }
      if (parsed.exp && Date.now() > Number(parsed.exp)) {
        Swal.fire({ icon: "error", title: "QR Kedaluwarsa", text: "Scan QR terbaru di layar guru." });
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      const [resSesi, resSiswa, resAbsen] = await Promise.all([
        fetch(`${SCRIPT_URL}?action=get_sesi&id_kelas=${encodeURIComponent(parsed.id_kelas)}`),
        fetch(`${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(parsed.id_kelas)}`),
        fetch(
          `${SCRIPT_URL}?action=get_absensi&id_kelas=${encodeURIComponent(
            parsed.id_kelas
          )}&tanggal=${encodeURIComponent(today)}`
        ),
      ]);
      const [sesiData, dataSiswa, dataAbsen] = await Promise.all([
        resSesi.json(),
        resSiswa.json(),
        resAbsen.json(),
      ]);

      if (!sesiData || String(sesiData.status || "").toUpperCase() !== "AKTIF") {
        Swal.fire({ icon: "error", title: "Kelas Berakhir", text: "Sesi absensi sudah ditutup." });
        return;
      }

      const serverUnlockKey = String(sesiData.unlock_key || "default");
      const lockKey = `absen_lock_${parsed.session_id}_${serverUnlockKey}`;
      if (localStorage.getItem(lockKey) === "done") {
        Swal.fire({
          icon: "warning",
          title: "Perangkat Terkunci",
          text: "Perangkat ini sudah digunakan untuk absen.",
        });
        return;
      }

      setActiveUnlockKey(serverUnlockKey);
      setQrData(parsed);
      setStep("form");
      setFotoBase64("");
      setSelectedSiswaId("");
      setLoadingSiswa(false);

      const sudahIds = new Set(
        (Array.isArray(dataAbsen) ? dataAbsen : [])
          .filter((a) => String(a.status).toUpperCase() === "HADIR")
          .map((a) => String(a.id_siswa))
      );
      const belumAbsen = (Array.isArray(dataSiswa) ? dataSiswa : []).filter(
        (s) => !sudahIds.has(String(s.id_siswa))
      );
      setDaftarSiswaAbsen(belumAbsen);
    } catch {
      Swal.fire({ icon: "error", title: "QR Tidak Dikenali" });
    }
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 100);
    } catch {
      Swal.fire({ icon: "error", title: "Kamera depan gagal dibuka" });
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  function captureSelfie() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = 480;
    const height = Math.round((video.videoHeight / video.videoWidth) * width) || 360;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);
    setFotoBase64(canvas.toDataURL("image/jpeg", 0.72));
    stopCamera();
  }

  async function handleSubmitAbsen(e) {
    e.preventDefault();
    if (!selectedSiswaId || !fotoBase64) return;
    const now = new Date();
    const tanggal = now.toISOString().split("T")[0];
    const jam = now.toTimeString().slice(0, 5);
    const siswaObj = daftarSiswaAbsen.find((s) => String(s.id_siswa) === String(selectedSiswaId));

    setSubmitting(true);
    try {
      const res = await fetch(SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "submit_absen",
          id_kelas: qrData.id_kelas,
          session_id: qrData.session_id,
          token_kode: qrData.token_kode,
          id_siswa: selectedSiswaId,
          tanggal,
          jam,
          foto_base64: fotoBase64,
        }),
      });
      const result = await res.json();
      if (result.status !== "success") {
        Swal.fire({ icon: "error", title: "Gagal Absen", text: result.message });
        setSubmitting(false);
        return;
      }

      const profile = {
        id_siswa: String(selectedSiswaId),
        nama_siswa: siswaObj?.nama_siswa || "Siswa",
        nis: siswaObj?.nis || "-",
        id_kelas: String(qrData.id_kelas),
        nama_kelas: qrData.nama_kelas || qrData.id_kelas,
      };
      localStorage.setItem("siswa_last_profile", JSON.stringify(profile));
      setLastSiswa(profile);

      localStorage.setItem(`absen_lock_${qrData.session_id}_${activeUnlockKey}`, "done");
      setSuccessInfo({ ...profile, tanggal, jam });
      setStep("success");
    } catch {
      Swal.fire({ icon: "error", title: "Koneksi bermasalah" });
    } finally {
      setSubmitting(false);
    }
  }

  function goHome() {
    stopScanner();
    stopCamera();
    setStep("scan");
    setFotoBase64("");
    setSelectedSiswaId("");
    setQrData(null);
    setSelectedTugasMenuSiswa(null);
    setActiveKelompokModal(null);
    setMenu("home");
  }

  function getInitials(name = "") {
    const parts = String(name).trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(name).slice(0, 2).toUpperCase() || "?";
  }

  const siswaById = Object.fromEntries(siswaKelas.map((s) => [String(s.id_siswa), s]));

  const daftarTugasKelompok = Array.from(
    new Set(kelompokList.map((k) => parseTugasAndKelompok(k.nama_kelompok).tugas).filter(Boolean))
  );

  const daftarTugasMenuSiswa = Array.from(
    kelompokList
      .reduce((map, k) => {
        const info = parseTugasAndKelompok(k.nama_kelompok);
        if (!map.has(info.tugas)) {
          map.set(info.tugas, { nama_tugas: info.tugas, jumlah_kelompok: 0 });
        }
        map.get(info.tugas).jumlah_kelompok += 1;
        return map;
      }, new Map())
      .values()
  );

  function getKelompokDetailById(idKelompok) {
    const klp = kelompokList.find((k) => String(k.id_kelompok) === String(idKelompok));
    const info = parseTugasAndKelompok(klp?.nama_kelompok || "");
    const riwayat = nilaiKelompokList.filter((n) => String(n.id_kelompok) === String(idKelompok));
    const totalNilai = riwayat.reduce((sum, r) => sum + safeNum(r.nilai), 0);
    const anggota = (klp?.anggota_ids || []).map((id) => ({
      id,
      nama: siswaById[String(id)]?.nama_siswa || `ID ${id}`,
      nis: siswaById[String(id)]?.nis || "-",
    }));
    return {
      id_kelompok: String(idKelompok),
      nama_kelompok: info.kelompok,
      nama_tugas: info.tugas,
      anggota,
      riwayat,
      total_nilai: totalNilai,
    };
  }

  const kelompokDalamTugasSiswa = selectedTugasMenuSiswa
    ? kelompokList
        .filter((k) => parseTugasAndKelompok(k.nama_kelompok).tugas === selectedTugasMenuSiswa)
        .filter((k) => {
          if (!searchKelompok.trim()) return true;
          const q = searchKelompok.toLowerCase();
          const detail = getKelompokDetailById(k.id_kelompok);
          return (
            detail.nama_kelompok.toLowerCase().includes(q) ||
            detail.anggota.some((a) => a.nama.toLowerCase().includes(q))
          );
        })
    : [];

  const leaderboardKelompok = kelompokList
    .filter((k) => {
      if (selectedTugasKelompok === "ALL") return true;
      return parseTugasAndKelompok(k.nama_kelompok).tugas === selectedTugasKelompok;
    })
    .map((k) => {
      const detail = getKelompokDetailById(k.id_kelompok);
      return {
        id_kelompok: k.id_kelompok,
        nama_kelompok: detail.nama_kelompok,
        nama_tugas: detail.nama_tugas,
        total_nilai: detail.total_nilai,
        jumlah_penilaian: detail.riwayat.length,
        jumlah_anggota: k.anggota_ids.length,
      };
    })
    .sort((a, b) => b.total_nilai - a.total_nilai || a.nama_kelompok.localeCompare(b.nama_kelompok));

  const kelasNameMap = Object.fromEntries(daftarKelas.map((k) => [String(k.id_kelas), k.nama_kelas]));
  const nilaiMap = nilaiList.reduce((acc, item) => {
    const key = `${item.id_kelas}-${item.id_siswa}`;
    if (!acc[key]) acc[key] = { total_nilai: 0, jumlah_tugas: 0 };
    acc[key].total_nilai += safeNum(item.nilai);
    acc[key].jumlah_tugas += 1;
    return acc;
  }, {});

  const leaderboard = allSiswa
    .map((s) => {
      const stat = nilaiMap[`${s.id_kelas}-${s.id_siswa}`] || { total_nilai: 0, jumlah_tugas: 0 };
      return {
        id_siswa: s.id_siswa,
        nama_siswa: s.nama_siswa,
        id_kelas: String(s.id_kelas),
        nama_kelas: kelasNameMap[String(s.id_kelas)] || String(s.id_kelas),
        total_nilai: stat.total_nilai,
        jumlah_tugas: stat.jumlah_tugas,
      };
    })
    .sort((a, b) => b.total_nilai - a.total_nilai || a.nama_siswa.localeCompare(b.nama_siswa));

  const menuTitle = {
    home: "Portal Siswa",
    absen: "Absensi QR",
    leaderboard: "Leaderboard",
    kelompok: "Daftar Kelompok",
    nilai_kelompok: "Nilai Kelompok",
    riwayat: "Riwayat Saya",
  }[menu];

  return (
    <div
      className={`min-h-screen bg-[#f4f7fb] text-slate-800 relative overflow-x-hidden flex flex-col items-center justify-center p-4 select-none transition ${
        isBlurred ? "blur-md brightness-75" : ""
      }`}
    >
      {/* Watermark tipis anti-screenshot */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.04] flex items-center justify-center rotate-[-24deg] z-0">
        <span className="text-4xl font-black tracking-widest uppercase text-slate-900">
          {lastSiswa?.nama_siswa || "PORTAL ABSENSI"} • {lastSiswa?.nama_kelas || "DO NOT SCREENSHOT"}
        </span>
      </div>

      <div className="relative z-10 w-full max-w-md bg-white/90 backdrop-blur-xl border border-white rounded-[30px] shadow-[0_20px_60px_rgba(15,23,42,0.08)] overflow-hidden">
        <div className="px-5 pt-5 pb-4 bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30">
                <Sparkles size={19} />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight">{menuTitle}</h1>
                <p className="text-[11px] text-indigo-100 mt-0.5">Absensi QR • Rank • Kelompok</p>
              </div>
            </div>
            {menu !== "home" && (
              <button
                onClick={goHome}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/30 text-xs font-semibold"
              >
                <Home size={13} /> Home
              </button>
            )}
          </div>
        </div>

        <div className="p-5">
          {menu === "home" && (
            <div className="space-y-4">
              <div className="px-4 py-3 rounded-2xl bg-indigo-50/80 border border-indigo-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800">Selamat datang! 👋</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Pilih menu untuk mulai aktivitas hari ini</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                  ● ONLINE
                </span>
              </div>

              <button
                onClick={() => {
                  setStep("scan");
                  setMenu("absen");
                }}
                className="group w-full p-5 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-left flex items-center justify-between shadow-lg shadow-indigo-500/25 transition"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                    <QrCode size={25} className="text-white" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-white">Lakukan Absen</h2>
                    <p className="text-xs text-indigo-100">Scan QR guru & verifikasi selfie</p>
                  </div>
                </div>
                <ChevronRight size={20} className="text-white/80" />
              </button>

              {lastSiswa && (
                <button
                  onClick={() => {
                    setMenu("riwayat");
                    loadRiwayatSaya(lastSiswa);
                  }}
                  className="w-full p-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                      <History size={18} />
                    </div>
                    <div>
                      <h2 className="font-bold text-sm text-emerald-900">Riwayat & Nilai Saya</h2>
                      <p className="text-[11px] text-emerald-700">{lastSiswa.nama_siswa}</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-emerald-600" />
                </button>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setMenu("kelompok")}
                  className="p-4 rounded-2xl bg-white hover:bg-emerald-50/60 border border-slate-200 shadow-sm text-left space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <Users size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-slate-800">Kelompok</h2>
                    <p className="text-[11px] text-slate-500">Pilih tugas & tim</p>
                  </div>
                </button>

                <button
                  onClick={() => setMenu("nilai_kelompok")}
                  className="p-4 rounded-2xl bg-white hover:bg-sky-50/60 border border-slate-200 shadow-sm text-left space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                    <Award size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-slate-800">Nilai Kelompok</h2>
                    <p className="text-[11px] text-slate-500">Peringkat per tugas</p>
                  </div>
                </button>

                <button
                  onClick={() => setMenu("leaderboard")}
                  className="col-span-2 p-4 rounded-2xl bg-white hover:bg-amber-50/60 border border-slate-200 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                      <Trophy size={20} />
                    </div>
                    <div className="text-left">
                      <h2 className="font-bold text-sm text-slate-800">Leaderboard Individu</h2>
                      <p className="text-[11px] text-slate-500">Total nilai tugas + nilai kelompok</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-400" />
                </button>
              </div>
            </div>
          )}

          {(menu === "leaderboard" || menu === "kelompok" || menu === "nilai_kelompok") && (
            <div className="mb-4">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Kelas Aktif
              </label>
              <select
                value={selectedKelas}
                onChange={(e) => setSelectedKelas(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {daftarKelas.map((k) => (
                  <option key={k.id_kelas} value={k.id_kelas}>
                    {k.nama_kelas} ({k.tahun_ajaran})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* MENU RIWAYAT SAYA */}
          {menu === "riwayat" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-800 text-sm">{lastSiswa?.nama_siswa}</h2>
                  <p className="text-[11px] text-slate-500">
                    {lastSiswa?.nama_kelas} • NIS: {lastSiswa?.nis}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase text-indigo-600 font-bold block">Total Nilai</span>
                  <span className="text-xl font-extrabold text-indigo-700">
                    {riwayatData?.total_nilai ?? 0}
                  </span>
                </div>
              </div>

              {loadingData ? (
                <div className="py-10 text-center text-xs text-slate-400 animate-pulse">Memuat riwayat...</div>
              ) : riwayatData ? (
                <>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: "Hadir", val: riwayatData.summary?.HADIR || 0, cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                      { label: "Izin", val: riwayatData.summary?.IZIN || 0, cls: "bg-sky-50 text-sky-700 border-sky-200" },
                      { label: "Sakit", val: riwayatData.summary?.SAKIT || 0, cls: "bg-amber-50 text-amber-700 border-amber-200" },
                      { label: "Alfa", val: (riwayatData.summary?.["TIDAK HADIR"] || 0) + (riwayatData.summary?.ALFA || 0), cls: "bg-rose-50 text-rose-700 border-rose-200" },
                    ].map((b) => (
                      <div key={b.label} className={`p-2 rounded-xl border ${b.cls}`}>
                        <span className="text-lg font-extrabold block leading-none">{b.val}</span>
                        <span className="text-[10px] font-bold">{b.label}</span>
                      </div>
                    ))}
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Riwayat Nilai Terbaru
                    </h3>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {(riwayatData.nilai || []).length > 0 ? (
                        riwayatData.nilai.map((n, i) => (
                          <div key={i} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                            <div className="min-w-0 pr-2">
                              <p className="font-semibold text-slate-800 truncate">{n.keterangan || "Tugas"}</p>
                              <p className="text-[10px] text-slate-400">{n.tanggal}</p>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-700 font-bold shrink-0">
                              +{safeNum(n.nilai)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400 text-center py-3">Belum ada nilai masuk.</p>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">Riwayat belum tersedia.</p>
              )}
            </div>
          )}

          {menu === "absen" && (
            <div className="space-y-4">
              {step === "scan" && (
                <div className="space-y-4">
                  <div className="rounded-2xl overflow-hidden bg-slate-50 border-2 border-dashed border-slate-200 min-h-[250px] flex flex-col items-center justify-center p-4">
                    {scanning ? (
                      <div id="qr-reader" className="w-full" />
                    ) : (
                      <div className="text-center space-y-2.5 py-8">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-100 flex items-center justify-center">
                          <QrCode size={32} className="text-indigo-600" />
                        </div>
                        <p className="text-xs text-slate-500">Arahkan kamera belakang ke QR Code guru</p>
                      </div>
                    )}
                  </div>
                  {scanError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs">{scanError}</div>
                  )}
                  {!scanning ? (
                    <button
                      onClick={startScanner}
                      className="w-full py-3.5 rounded-2xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <Camera size={18} /> Buka Kamera & Scan QR
                    </button>
                  ) : (
                    <button onClick={stopScanner} className="w-full py-3 rounded-2xl bg-slate-200 text-slate-700 font-semibold text-sm">
                      Tutup Kamera
                    </button>
                  )}
                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                    <ShieldCheck size={14} /> 1 perangkat hanya dapat absen 1x per sesi
                  </div>
                </div>
              )}

              {step === "form" && (
                <form onSubmit={handleSubmitAbsen} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setStep("scan");
                      }}
                      className="inline-flex items-center gap-1 text-xs text-slate-500"
                    >
                      <ArrowLeft size={14} /> Scan ulang
                    </button>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                      {qrData?.nama_kelas || qrData?.id_kelas}
                    </span>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                      <UserCheck size={14} className="text-indigo-600" /> Pilih Nama Kamu
                    </label>
                    <select
                      value={selectedSiswaId}
                      onChange={(e) => setSelectedSiswaId(e.target.value)}
                      required
                      className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium"
                    >
                      <option value="">-- Pilih nama kamu --</option>
                      {daftarSiswaAbsen.map((s) => (
                        <option key={s.id_siswa} value={s.id_siswa}>
                          {s.nama_siswa} ({s.nis})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                      <Camera size={14} className="text-indigo-600" /> Foto Selfie Verifikasi
                    </label>
                    <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                      {fotoBase64 ? (
                        <img src={fotoBase64} alt="Selfie" className="w-full object-cover" />
                      ) : cameraActive ? (
                        <video ref={videoRef} autoPlay playsInline muted className="w-full object-cover scale-x-[-1]" />
                      ) : (
                        <div className="py-10 text-center text-xs text-slate-400">Kamera depan belum aktif</div>
                      )}
                    </div>
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="mt-2.5 flex gap-2">
                      {!cameraActive && !fotoBase64 && (
                        <button type="button" onClick={startCamera} className="w-full py-2.5 rounded-xl bg-slate-100 border text-slate-700 text-xs font-semibold">
                          Aktifkan Kamera Depan
                        </button>
                      )}
                      {cameraActive && (
                        <button type="button" onClick={captureSelfie} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                          📸 Jepret Selfie
                        </button>
                      )}
                      {fotoBase64 && (
                        <button type="button" onClick={() => { setFotoBase64(""); startCamera(); }} className="w-full py-2.5 rounded-xl bg-slate-100 border text-slate-700 text-xs font-semibold">
                          Foto Ulang
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !selectedSiswaId || !fotoBase64}
                    className="w-full py-3.5 rounded-2xl bg-indigo-600 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <Send size={16} /> {submitting ? "Mengunggah foto & absen..." : "Kirim Absensi Sekarang"}
                  </button>
                </form>
              )}

              {step === "success" && (
                <div className="text-center py-5 space-y-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 size={36} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Absensi Berhasil!</h2>
                    <p className="text-xs text-slate-500 mt-1">Kehadiran & bukti selfie sudah terkirim.</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Nama</span>
                      <span className="font-bold text-slate-800">{successInfo?.nama_siswa}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Kelas</span>
                      <span className="font-semibold text-indigo-600">{successInfo?.nama_kelas}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Waktu</span>
                      <span className="font-mono font-semibold text-emerald-600">
                        {successInfo?.tanggal} • {successInfo?.jam}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setMenu("riwayat");
                      loadRiwayatSaya(successInfo);
                    }}
                    className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <History size={15} /> Lihat Riwayat & Nilai Saya
                  </button>
                  <button onClick={goHome} className="w-full py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold">
                    Kembali ke Home Menu
                  </button>
                </div>
              )}
            </div>
          )}

          {menu === "leaderboard" && (
            <div className="space-y-3">
              <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  onClick={() => setRankScope("kelas")}
                  className={`flex-1 py-2 rounded-lg ${rankScope === "kelas" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"}`}
                >
                  Per Kelas
                </button>
                <button
                  onClick={() => setRankScope("semua")}
                  className={`flex-1 py-2 rounded-lg ${rankScope === "semua" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"}`}
                >
                  Semua Kelas
                </button>
              </div>
              {loadingData ? (
                <div className="py-10 text-center text-xs text-slate-400 animate-pulse">Memuat leaderboard...</div>
              ) : (
                <div className="space-y-2 max-h-[380px] overflow-y-auto">
                  {leaderboard.map((row, idx) => (
                    <div
                      key={`${row.id_kelas}-${row.id_siswa}`}
                      className="px-3.5 py-3 rounded-2xl border bg-white border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-bold w-7 text-center text-base shrink-0">
                          {idx === 0 && row.total_nilai > 0 ? "🥇" : idx === 1 && row.total_nilai > 0 ? "🥈" : idx === 2 && row.total_nilai > 0 ? "🥉" : `#${idx + 1}`}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 text-sm truncate">{row.nama_siswa}</p>
                          <p className="text-[11px] text-slate-500">{row.jumlah_tugas} penilaian</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-700 font-bold text-sm">
                        {row.total_nilai}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {menu === "kelompok" && (
            <div className="space-y-3">
              {loadingData ? (
                <div className="py-10 text-center text-xs text-slate-400 animate-pulse">Memuat tugas...</div>
              ) : !selectedTugasMenuSiswa ? (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
                  {daftarTugasMenuSiswa.map((t) => (
                    <button
                      key={t.nama_tugas}
                      type="button"
                      onClick={() => setSelectedTugasMenuSiswa(t.nama_tugas)}
                      className="w-full text-left p-4 rounded-2xl bg-white hover:bg-emerald-50 border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                          <FolderOpen size={18} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-slate-800 truncate">{t.nama_tugas}</h3>
                          <p className="text-[11px] text-slate-500">{t.jumlah_kelompok} kelompok</p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-400" />
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTugasMenuSiswa(null);
                        setSearchKelompok("");
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                    >
                      <ArrowLeft size={14} /> Daftar Tugas
                    </button>
                    <span className="text-xs font-bold text-emerald-700 truncate">{selectedTugasMenuSiswa}</span>
                  </div>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari nama kamu atau kelompok..."
                      value={searchKelompok}
                      onChange={(e) => setSearchKelompok(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="space-y-2.5 max-h-[320px] overflow-y-auto">
                    {kelompokDalamTugasSiswa.map((k) => {
                      const detail = getKelompokDetailById(k.id_kelompok);
                      return (
                        <button
                          key={k.id_kelompok}
                          type="button"
                          onClick={() => setActiveKelompokModal(detail)}
                          className="w-full text-left p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <h3 className="font-bold text-sm text-slate-800">{detail.nama_kelompok}</h3>
                            <p className="text-[11px] text-slate-500 line-clamp-1">
                              {detail.anggota.map((a) => a.nama).join(", ")}
                            </p>
                          </div>
                          <span className="font-bold text-sm text-indigo-600">{detail.total_nilai}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {menu === "nilai_kelompok" && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-100">
                <label className="text-[11px] font-bold text-sky-700 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                  <ClipboardList size={13} /> Pilih Tugas
                </label>
                <select
                  value={selectedTugasKelompok}
                  onChange={(e) => setSelectedTugasKelompok(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm font-semibold"
                >
                  <option value="ALL">Semua Tugas</option>
                  {daftarTugasKelompok.map((tugas) => (
                    <option key={tugas} value={tugas}>
                      {tugas}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
                {leaderboardKelompok.map((row, idx) => (
                  <button
                    key={row.id_kelompok}
                    type="button"
                    onClick={() => setActiveKelompokModal(getKelompokDetailById(row.id_kelompok))}
                    className="w-full text-left px-4 py-3.5 rounded-2xl border bg-white border-slate-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-bold w-7 text-center text-base">
                        {idx === 0 && row.total_nilai > 0 ? "🥇" : idx === 1 && row.total_nilai > 0 ? "🥈" : idx === 2 && row.total_nilai > 0 ? "🥉" : `#${idx + 1}`}
                      </span>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase text-indigo-600 block truncate">{row.nama_tugas}</span>
                        <p className="font-bold text-slate-800 text-sm truncate">{row.nama_kelompok}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-sky-100 text-sky-700 font-bold text-sm">
                      {row.total_nilai}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {activeKelompokModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveKelompokModal(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">{activeKelompokModal.nama_kelompok}</h2>
                <p className="text-xs text-indigo-100">{activeKelompokModal.nama_tugas}</p>
              </div>
              <button onClick={() => setActiveKelompokModal(null)} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-5 overflow-y-auto">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-between">
                <span className="text-xs uppercase text-indigo-600 font-bold">Total Nilai</span>
                <span className="text-3xl font-extrabold text-indigo-700">{activeKelompokModal.total_nilai}</span>
              </div>
              <div className="space-y-2">
                {activeKelompokModal.anggota.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(a.nama)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{a.nama}</p>
                      <p className="text-[10px] text-slate-500 font-mono">NIS: {a.nis}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                {activeKelompokModal.riwayat.map((r, i) => (
                  <div key={i} className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                        <FileText size={12} className="text-slate-400" />
                        {r.keterangan || activeKelompokModal.nama_tugas}
                      </p>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Calendar size={11} /> {r.tanggal || "-"}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700 font-bold text-sm">
                      +{safeNum(r.nilai)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}