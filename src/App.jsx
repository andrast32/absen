import { useState, useEffect, useRef, useMemo } from "react";
import { Html5Qrcode } from "html5-qrcode";
import Swal from "sweetalert2";
import {
  QrCode,
  Camera,
  CheckCircle2,
  UserCheck,
  ArrowLeft,
  Send,
  ShieldCheck,
  Trophy,
  Users,
  Award,
  Home,
  X,
  ChevronRight,
  Calendar,
  FileText,
  ClipboardList,
  FolderOpen,
  History,
  Search,
  Crown,
  RefreshCw,
  Coffee,
  TrendingUp,
} from "lucide-react";

const SCRIPT_URL = (import.meta.env.VITE_SCRIPT_URL || "").trim();

// ==================== HELPERS ====================
function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

function sanitizeSearch(val = "") {
  return String(val).replace(/[<>{}]/g, "").slice(0, 60);
}

async function safeFetch(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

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

function getInitials(name = "") {
  const parts = String(name).trim().split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase() || "?";
}

// ==================== BRAND & COFFEE ANIMATIONS ====================
function AppLogo() {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-7 h-7">
      <path d="M5 13V9.5C5 7.015 7.015 5 9.5 5H13" stroke="#1F1512" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M27 5H30.5C32.985 5 35 7.015 35 9.5V13" stroke="#1F1512" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M35 27V30.5C35 32.985 32.985 35 30.5 35H27" stroke="#1F1512" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M13 35H9.5C7.015 35 5 32.985 5 30.5V27" stroke="#1F1512" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="9.5" y="9.5" width="21" height="21" rx="5.5" fill="#1F1512" fillOpacity="0.12" />
      <path d="M14.5 20.8L18.2 24.5L26 15.8" stroke="#1F1512" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CoffeeBrewLoader({ label = "Menyeduh data terbaru...", sub = "Mohon tunggu sebentar" }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 px-4">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="w-24 h-24 overflow-visible drop-shadow-md">
          <defs>
            <linearGradient id="cupGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#F8F4EE" />
              <stop offset="100%" stopColor="#E6DACB" />
            </linearGradient>
            <radialGradient id="espressoGrad" cx="45%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#5C3A21" />
              <stop offset="55%" stopColor="#3B2314" />
              <stop offset="100%" stopColor="#1F1109" />
            </radialGradient>
            <linearGradient id="spoonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="50%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>

          <circle cx="20" cy="24" r="1.5" fill="#C8A27A" className="animate-aroma-1" />
          <circle cx="61" cy="21" r="1.8" fill="#B08968" className="animate-aroma-2" />
          <circle cx="52" cy="14" r="1.3" fill="#DDB892" className="animate-aroma-3" />

          <path d="M29 29 C26 23, 32 18, 28 11" stroke="#C8A27A" strokeWidth="2.2" strokeLinecap="round" fill="none" className="animate-steam-1" />
          <path d="M40 27 C37 20, 44 15, 40 7" stroke="#A67B5B" strokeWidth="2.5" strokeLinecap="round" fill="none" className="animate-steam-2" />
          <path d="M51 29 C48 23, 54 18, 50 12" stroke="#DDB892" strokeWidth="2" strokeLinecap="round" fill="none" className="animate-steam-3" />

          <g className="animate-spoon-orbit">
            <line x1="40" y1="42" x2="45" y2="14" stroke="url(#spoonGrad)" strokeWidth="3.4" strokeLinecap="round" />
            <ellipse cx="45.6" cy="12" rx="3" ry="3.8" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          </g>

          <ellipse cx="40" cy="70" rx="28" ry="4.5" fill="#1F1512" opacity="0.14" />
          <ellipse cx="40" cy="67" rx="26" ry="5" fill="#EFE6DA" stroke="#1F1512" strokeWidth="2" />
          <ellipse cx="40" cy="66" rx="18" ry="2.8" fill="#E3D3BE" opacity="0.7" />

          <path d="M58 43 C69 43, 69 57, 57 59" stroke="#1F1512" strokeWidth="4.2" fill="none" strokeLinecap="round" />
          <path d="M58 43 C67 43, 67 57, 57 59" stroke="#F8F4EE" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.8" />

          <path
            d="M19 41 L22 60 C22.8 65, 29 68, 40 68 C51 68, 57.2 65, 58 60 L61 41 Z"
            fill="url(#cupGrad)"
            stroke="#1F1512"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M24 44 L26 59" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />

          <ellipse cx="40" cy="41" rx="21" ry="7.6" fill="url(#espressoGrad)" stroke="#1F1512" strokeWidth="2.2" />

          <ellipse cx="40" cy="41" rx="11" ry="3.8" fill="none" stroke="#E8C9A6" strokeWidth="1.1" className="animate-coffee-ripple" />
          <ellipse cx="40" cy="41" rx="11" ry="3.8" fill="none" stroke="#D4A373" strokeWidth="0.9" className="animate-coffee-ripple-delay" />

          <g className="animate-coffee-swirl">
            <path d="M27 41 C31 35.5, 49 35.5, 53 41" stroke="#E8C9A6" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.92" />
            <path d="M51 42.5 C46 46.5, 33 46.5, 29 42.5" stroke="#C8A27A" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.85" />
            <circle cx="40" cy="39" r="2.1" fill="#F5ECE1" opacity="0.9" />
          </g>
        </svg>
      </div>
      <div className="text-center mt-1 space-y-0.5">
        <p className="text-xs font-extrabold text-[#3E2723] tracking-wide flex items-center justify-center gap-1.5">
          <Coffee size={13} className="text-[#8C6239]" />
          {label}
        </p>
        <p className="text-[10px] text-slate-500">{sub}</p>
      </div>
    </div>
  );
}

function SkeletonList({ count = 4 }) {
  return (
    <div className="space-y-2.5 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-16 rounded-2xl bg-white border border-slate-200/80 px-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3 w-2/3">
            <div className="w-10 h-10 rounded-xl bg-slate-200 shrink-0" />
            <div className="space-y-2 w-full">
              <div className="h-3 bg-slate-200 rounded-full w-3/4" />
              <div className="h-2.5 bg-slate-100 rounded-full w-1/2" />
            </div>
          </div>
          <div className="w-12 h-7 rounded-xl bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

function PodiumTop3({ items = [], type = "siswa", onSelect }) {
  if (!items || items.length === 0) return null;
  const top1 = items[0];
  const top2 = items[1];
  const top3 = items[2];

  const renderSlot = (item, rank) => {
    if (!item) return <div className="flex-1" />;
    const isFirst = rank === 1;
    const label = type === "siswa" ? item.nama_siswa : item.nama_kelompok;
    const sub = type === "siswa" ? `${item.jumlah_tugas} tugas` : item.nama_tugas;

    const styles = {
      1: {
        avatar: "bg-[#1F1512] text-[#E8C9A6] ring-4 ring-[#F5ECE1] w-14 h-14 text-sm 2xl:w-20 2xl:h-20 2xl:text-lg shadow-md",
        bar: "bg-gradient-to-t from-[#1F1512] to-[#3E2723] text-white h-22 2xl:h-30",
        badge: "bg-amber-100 text-amber-800",
      },
      2: {
        avatar: "bg-slate-200 text-slate-700 ring-4 ring-white w-12 h-12 text-xs 2xl:w-16 2xl:h-16 2xl:text-base shadow-sm",
        bar: "bg-gradient-to-t from-slate-400 to-slate-300 text-white h-16 2xl:h-22",
        badge: "bg-slate-100 text-slate-700",
      },
      3: {
        avatar: "bg-amber-100 text-amber-800 ring-4 ring-white w-12 h-12 text-xs 2xl:w-16 2xl:h-16 2xl:text-base shadow-sm",
        bar: "bg-gradient-to-t from-[#B08968] to-[#DDB892] text-[#1F1512] h-12 2xl:h-18",
        badge: "bg-orange-50 text-amber-800",
      },
    }[rank];

    return (
      <button
        type="button"
        onClick={() => onSelect && onSelect(item)}
        className={`flex-1 flex flex-col items-center justify-end min-w-0 ${onSelect ? "active:scale-95 transition" : "cursor-default"}`}
      >
        {isFirst && <Crown size={18} className="text-amber-500 fill-amber-300 mb-1 2xl:w-7 2xl:h-7" />}
        <div className={`rounded-full font-extrabold flex items-center justify-center ${styles.avatar}`}>
          {getInitials(label)}
        </div>
        <p className="text-[11px] 2xl:text-base font-bold text-slate-800 mt-1.5 truncate max-w-full px-1">{label}</p>
        <p className="text-[9px] 2xl:text-xs text-slate-500 truncate max-w-full px-1 mb-1">{sub}</p>
        <span className={`px-2 py-0.5 rounded-full text-[10px] 2xl:text-sm font-extrabold mb-1.5 ${styles.badge}`}>
          {item.total_nilai} pts
        </span>
        <div className={`w-full rounded-t-2xl flex items-start justify-center pt-2 font-black text-base 2xl:text-2xl ${styles.bar}`}>
          #{rank}
        </div>
      </button>
    );
  };

  return (
    <div className="pt-5 px-3 pb-1 bg-white border border-slate-200 rounded-3xl flex items-end gap-2 shadow-sm">
      {renderSlot(top2, 2)}
      {renderSlot(top1, 1)}
      {renderSlot(top3, 3)}
    </div>
  );
}

// ==================== MAIN APP ====================
export default function App() {
  const [menu, setMenu] = useState("home");
  const [tabSwitching, setTabSwitching] = useState(false);
  const [isBlurred, setIsBlurred] = useState(false);
  const [isIOS] = useState(() => isIOSDevice());
  const tabTimerRef = useRef(null);

  const [daftarKelas, setDaftarKelas] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState("");
  const [loadingData, setLoadingData] = useState(false);
  const [fetchError, setFetchError] = useState("");

  const [siswaKelas, setSiswaKelas] = useState([]);
  const [allSiswa, setAllSiswa] = useState([]);
  const [nilaiList, setNilaiList] = useState([]);
  const [rankScope, setRankScope] = useState("kelas");
  const [kelompokList, setKelompokList] = useState([]);
  const [nilaiKelompokList, setNilaiKelompokList] = useState([]);

  const [selectedTugasKelompok, setSelectedTugasKelompok] = useState("ALL");
  const [selectedTugasMenuSiswa, setSelectedTugasMenuSiswa] = useState(null);
  const [searchKelompok, setSearchKelompok] = useState("");
  const [searchRank, setSearchRank] = useState("");
  const [activeKelompokModal, setActiveKelompokModal] = useState(null);

  const [lastSiswa, setLastSiswa] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("siswa_last_profile") || "null");
    } catch {
      return null;
    }
  });
  const [riwayatData, setRiwayatData] = useState({
    total_nilai: 0,
    summary: { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0 },
    nilai: [],
  });
  const [myRank, setMyRank] = useState({ kelas: null, totalKelas: 0, all: null, totalAll: 0 });

  // Absensi QR
  const [step, setStep] = useState("scan");
  const [qrData, setQrData] = useState(null);
  const [activeUnlockKey, setActiveUnlockKey] = useState("default");
  const [daftarSiswaAbsen, setDaftarSiswaAbsen] = useState([]);
  const [selectedSiswaId, setSelectedSiswaId] = useState("");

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

  // Proteksi screenshot ringan
  useEffect(() => {
    const onBlur = () => setIsBlurred(true);
    const onFocus = () => setIsBlurred(false);
    const onVis = () => setIsBlurred(document.hidden);
    const onContext = (e) => e.preventDefault();
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("contextmenu", onContext);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("contextmenu", onContext);
      if (tabTimerRef.current) clearTimeout(tabTimerRef.current);
    };
  }, []);

  useEffect(() => {
    loadKelas();
    return () => {
      stopScanner();
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (lastSiswa?.id_siswa || lastSiswa?.nama_siswa) {
      loadRiwayatSaya(lastSiswa);
      loadMyRank(lastSiswa);
    }
  }, []);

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

  async function loadKelas() {
    if (!SCRIPT_URL) {
      setFetchError("VITE_SCRIPT_URL belum diatur di environment (.env / Vercel).");
      return;
    }
    setFetchError("");
    try {
      const res = await safeFetch(`${SCRIPT_URL}?action=get_kelas&_t=${Date.now()}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setDaftarKelas(list);
      if (list.length > 0 && !selectedKelas) {
        setSelectedKelas(String(list[0].id_kelas));
      }
    } catch (err) {
      setFetchError(`Gagal mengambil daftar kelas: ${err?.message || "Cek koneksi / URL script"}`);
    }
  }

  async function loadMyRank(profile = lastSiswa) {
    if (!profile || !SCRIPT_URL) return;
    try {
      const ts = Date.now();
      const [resNilai, resSiswa] = await Promise.all([
        safeFetch(`${SCRIPT_URL}?action=get_nilai&id_kelas=ALL&_t=${ts}`),
        safeFetch(`${SCRIPT_URL}?action=get_siswa&_t=${ts}`),
      ]);
      const [dNilai, dSiswa] = await Promise.all([resNilai.json(), resSiswa.json()]);
      const nList = Array.isArray(dNilai) ? dNilai : [];
      const sList = Array.isArray(dSiswa) ? dSiswa : [];

      const nMap = nList.reduce((acc, item) => {
        const key = `${String(item.id_kelas || "").trim()}-${String(item.id_siswa || "").trim()}`;
        acc[key] = (acc[key] || 0) + safeNum(item.nilai);
        return acc;
      }, {});

      const rankedAll = sList
        .map((s) => {
          const sid = String(s.id_siswa || "").trim();
          const kid = String(s.id_kelas || "").trim();
          return {
            id_siswa: sid,
            id_kelas: kid,
            nis: String(s.nis || "").trim(),
            nama_siswa: String(s.nama_siswa || "").trim(),
            total: nMap[`${kid}-${sid}`] || 0,
          };
        })
        .sort((a, b) => b.total - a.total || a.nama_siswa.localeCompare(b.nama_siswa));

      const pId = String(profile.id_siswa || "").trim();
      const pKelas = String(profile.id_kelas || "").trim();
      const pNis = String(profile.nis || "").trim();
      const pNama = String(profile.nama_siswa || "").trim().toLowerCase();

      let idxAll = rankedAll.findIndex((r) => r.id_siswa === pId && r.id_kelas === pKelas);
      if (idxAll === -1 && pNis && pNis !== "-") idxAll = rankedAll.findIndex((r) => r.nis === pNis);
      if (idxAll === -1 && pNama) idxAll = rankedAll.findIndex((r) => r.nama_siswa.toLowerCase() === pNama);

      const targetKelas = idxAll !== -1 ? rankedAll[idxAll].id_kelas : pKelas;
      const rankedKelas = rankedAll.filter((r) => r.id_kelas === targetKelas);
      const idxKelas = idxAll !== -1 ? rankedKelas.findIndex((r) => r.id_siswa === rankedAll[idxAll].id_siswa) : -1;

      setMyRank({
        kelas: idxKelas !== -1 ? idxKelas + 1 : null,
        totalKelas: rankedKelas.length,
        all: idxAll !== -1 ? idxAll + 1 : null,
        totalAll: rankedAll.length,
      });
    } catch {}
  }

  async function loadLeaderboard() {
    if (!SCRIPT_URL || !selectedKelas) return;
    setLoadingData(true);
    setFetchError("");
    try {
      const ts = Date.now();
      const target = rankScope === "semua" ? "ALL" : selectedKelas;
      const siswaUrl =
        rankScope === "semua"
          ? `${SCRIPT_URL}?action=get_siswa&_t=${ts}`
          : `${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(selectedKelas)}&_t=${ts}`;
      const [resNilai, resSiswa] = await Promise.all([
        safeFetch(`${SCRIPT_URL}?action=get_nilai&id_kelas=${encodeURIComponent(target)}&_t=${ts}`),
        safeFetch(siswaUrl),
      ]);
      const [dNilai, dSiswa] = await Promise.all([resNilai.json(), resSiswa.json()]);
      setNilaiList(Array.isArray(dNilai) ? dNilai : []);
      setAllSiswa(Array.isArray(dSiswa) ? dSiswa : []);
    } catch (err) {
      setFetchError(`Gagal mengambil leaderboard: ${err?.message || "Error jaringan"}`);
      setNilaiList([]);
      setAllSiswa([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadKelompokData() {
    if (!SCRIPT_URL || !selectedKelas) return;
    setLoadingData(true);
    setFetchError("");
    try {
      const ts = Date.now();
      const [resSiswa, resKlp, resNilaiKlp] = await Promise.all([
        safeFetch(`${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(selectedKelas)}&_t=${ts}`),
        safeFetch(`${SCRIPT_URL}?action=get_kelompok&id_kelas=${encodeURIComponent(selectedKelas)}&_t=${ts}`),
        safeFetch(`${SCRIPT_URL}?action=get_nilai_kelompok&id_kelas=${encodeURIComponent(selectedKelas)}&_t=${ts}`),
      ]);
      const [dSiswa, dKlp, dNilaiKlp] = await Promise.all([resSiswa.json(), resKlp.json(), resNilaiKlp.json()]);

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

      setSiswaKelas(Array.isArray(dSiswa) ? dSiswa : []);
      setKelompokList(parsedKlp);
      setNilaiKelompokList(Array.isArray(dNilaiKlp) ? dNilaiKlp : []);
    } catch (err) {
      setFetchError(`Gagal mengambil data kelompok: ${err?.message || "Error jaringan"}`);
      setSiswaKelas([]);
      setKelompokList([]);
      setNilaiKelompokList([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadRiwayatSaya(profile = lastSiswa) {
    if (!profile?.id_siswa || !SCRIPT_URL) {
      setRiwayatData({ total_nilai: 0, summary: { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0 }, nilai: [] });
      return;
    }
    setLoadingData(true);
    setFetchError("");
    try {
      const res = await safeFetch(
        `${SCRIPT_URL}?action=get_riwayat_siswa&id_siswa=${encodeURIComponent(profile.id_siswa)}&id_kelas=${encodeURIComponent(profile.id_kelas || "")}&_t=${Date.now()}`
      );
      const data = await res.json();
      setRiwayatData(
        data && typeof data === "object"
          ? data
          : { total_nilai: 0, summary: { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0 }, nilai: [] }
      );
    } catch (err) {
      setFetchError(`Gagal mengambil riwayat: ${err?.message || "Error jaringan"}`);
    } finally {
      setLoadingData(false);
    }
  }

  // ==================== QR & CAMERA ====================
  async function startScanner() {
    setScanError("");
    setScanning(true);
    setTimeout(async () => {
      try {
        const el = document.getElementById("qr-reader");
        if (!el) throw new Error("Elemen kamera belum siap.");
        const scanner = new Html5Qrcode("qr-reader");
        html5QrRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            await stopScanner();
            handleQrDecoded(decodedText);
          },
          () => {}
        );
      } catch (err) {
        setScanning(false);
        setScanError(`Kamera gagal dibuka: ${err?.message || "Pastikan izin kamera aktif."}`);
      }
    }, 200);
  }

  async function stopScanner() {
    if (html5QrRef.current) {
      try {
        await html5QrRef.current.stop();
        html5QrRef.current.clear();
      } catch {}
      html5QrRef.current = null;
    }
    setScanning(false);
  }

  async function handleQrDecoded(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed.id_kelas || !parsed.session_id || !parsed.token_kode) {
        Swal.fire({
          icon: "error",
          title: "QR Tidak Valid",
          text: "Data QR tidak lengkap (id_kelas / session_id / token_kode kosong).",
        });
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      const ts = Date.now(); // cache-buster agar tidak baca status lama

      const [resSesi, resSiswa, resAbsen] = await Promise.all([
        safeFetch(`${SCRIPT_URL}?action=get_sesi&id_kelas=${encodeURIComponent(parsed.id_kelas)}&_t=${ts}`),
        safeFetch(`${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(parsed.id_kelas)}&_t=${ts}`),
        safeFetch(`${SCRIPT_URL}?action=get_absensi&id_kelas=${encodeURIComponent(parsed.id_kelas)}&tanggal=${encodeURIComponent(today)}&_t=${ts}`),
      ]);

      const [sesiRaw, dataSiswa, dataAbsen] = await Promise.all([
        resSesi.json(),
        resSiswa.json(),
        resAbsen.json(),
      ]);

      const sesiData = Array.isArray(sesiRaw) ? sesiRaw[0] : sesiRaw?.data || sesiRaw;
      const statusSesi = String(sesiData?.status || "").trim().toUpperCase();
      const isAktif = ["AKTIF", "ACTIVE", "BUKA", "OPEN"].includes(statusSesi);

      if (!sesiData || !isAktif) {
        Swal.fire({
          icon: "error",
          title: "Kelas Berakhir",
          text: `Sesi absensi sudah ditutup. (Status dari server: "${statusSesi || "kosong"}", Kelas QR: "${parsed.id_kelas}")`,
        });
        return;
      }

      // Cek kunci perangkat (1 HP hanya 1x absen per sesi + unlock_key)
      const unlockKey = String(sesiData.unlock_key || "default");
      const lockStorageKey = `absen_lock_${parsed.id_kelas}_${parsed.session_id}_${unlockKey}`;
      if (localStorage.getItem(lockStorageKey) === "true") {
        Swal.fire({
          icon: "warning",
          title: "Perangkat Terkunci",
          text: "HP ini sudah digunakan untuk absen pada sesi ini. Minta guru klik Buka Kunci HP jika ingin scan ulang.",
        });
        return;
      }

      setActiveUnlockKey(unlockKey);
      setQrData(parsed);
      setStep("form");
      setFotoBase64("");
      setSelectedSiswaId("");

      const sudahIds = new Set(
        (Array.isArray(dataAbsen) ? dataAbsen : [])
          .filter((a) => String(a.status || "").trim().toUpperCase() === "HADIR")
          .map((a) => String(a.id_siswa))
      );
      setDaftarSiswaAbsen(
        (Array.isArray(dataSiswa) ? dataSiswa : []).filter((s) => !sudahIds.has(String(s.id_siswa)))
      );
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Gagal Membaca QR",
        text: err?.message || "Format QR tidak dikenali atau koneksi bermasalah.",
      });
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
    if (!selectedSiswaId || !fotoBase64 || submitting) return;
    const now = new Date();
    const tanggal = now.toISOString().split("T")[0];
    const jam = now.toTimeString().slice(0, 5);
    const siswaObj = daftarSiswaAbsen.find((s) => String(s.id_siswa) === String(selectedSiswaId));

    setSubmitting(true);
    try {
      const res = await safeFetch(SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "submit_absen",
          id_kelas: qrData.id_kelas,
          session_id: qrData.session_id,
          token_kode: qrData.token_kode,
          id_siswa: selectedSiswaId,
          nama_siswa: siswaObj?.nama_siswa || "",
          tanggal,
          jam,
          foto_base64: fotoBase64,
        }),
      });
      const result = await res.json();
      if (result.status !== "success") {
        Swal.fire({ icon: "error", title: "Gagal Absen", text: result.message });
        return;
      }

      // Kunci perangkat setelah berhasil absen
      const lockStorageKey = `absen_lock_${qrData.id_kelas}_${qrData.session_id}_${activeUnlockKey}`;
      localStorage.setItem(lockStorageKey, "true");

      const profile = {
        id_siswa: String(selectedSiswaId),
        nama_siswa: siswaObj?.nama_siswa || "Siswa",
        nis: siswaObj?.nis || "-",
        id_kelas: String(qrData.id_kelas),
        nama_kelas: qrData.nama_kelas || qrData.id_kelas,
      };
      localStorage.setItem("siswa_last_profile", JSON.stringify(profile));
      setLastSiswa(profile);
      loadRiwayatSaya(profile);
      loadMyRank(profile);
      setSuccessInfo({ ...profile, tanggal, jam });
      setStep("success");
    } catch {
      Swal.fire({ icon: "error", title: "Koneksi bermasalah", text: "Silakan coba beberapa saat lagi." });
    } finally {
      setSubmitting(false);
    }
  }

  function navigateTo(target) {
    if (target === menu && target !== "absen") return;
    stopScanner();
    stopCamera();
    if (target === "absen") setStep("scan");
    if (target === "riwayat" && lastSiswa) {
      loadRiwayatSaya(lastSiswa);
      loadMyRank(lastSiswa);
    }
    if (target === "home" && lastSiswa) loadMyRank(lastSiswa);
    setSelectedTugasMenuSiswa(null);
    setActiveKelompokModal(null);

    if (tabTimerRef.current) clearTimeout(tabTimerRef.current);
    setMenu(target);
    setTabSwitching(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    tabTimerRef.current = setTimeout(() => setTabSwitching(false), 260);
  }

  // ==================== COMPUTED DATA ====================
  const siswaById = useMemo(
    () => Object.fromEntries(siswaKelas.map((s) => [String(s.id_siswa), s])),
    [siswaKelas]
  );

  const daftarTugasKelompok = useMemo(
    () => Array.from(new Set(kelompokList.map((k) => parseTugasAndKelompok(k.nama_kelompok).tugas).filter(Boolean))),
    [kelompokList]
  );

  const daftarTugasMenuSiswa = useMemo(() => {
    return Array.from(
      kelompokList
        .reduce((map, k) => {
          const info = parseTugasAndKelompok(k.nama_kelompok);
          if (!map.has(info.tugas)) map.set(info.tugas, { nama_tugas: info.tugas, jumlah_kelompok: 0 });
          map.get(info.tugas).jumlah_kelompok += 1;
          return map;
        }, new Map())
        .values()
    );
  }, [kelompokList]);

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
          return detail.nama_kelompok.toLowerCase().includes(q) || detail.anggota.some((a) => a.nama.toLowerCase().includes(q));
        })
    : [];

  const leaderboardKelompok = kelompokList
    .filter((k) => (selectedTugasKelompok === "ALL" ? true : parseTugasAndKelompok(k.nama_kelompok).tugas === selectedTugasKelompok))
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
    .filter((r) => !searchRank.trim() || r.nama_siswa.toLowerCase().includes(searchRank.toLowerCase()))
    .sort((a, b) => b.total_nilai - a.total_nilai || a.nama_siswa.localeCompare(b.nama_siswa));

  const menuMeta = {
    home: { title: "Portal Siswa", sub: "Absensi QR • Rank • Kelompok" },
    absen: { title: "Absensi QR", sub: "Scan QR guru & verifikasi selfie" },
    leaderboard: { title: "Leaderboard", sub: "Peringkat total nilai siswa" },
    kelompok: { title: "Daftar Kelompok", sub: "Pembagian tim & anggota tugas" },
    nilai_kelompok: { title: "Nilai Kelompok", sub: "Peringkat kelompok per tugas" },
    riwayat: { title: "Riwayat Saya", sub: "Rekap kehadiran & nilai terbaru" },
  }[menu];

  const navItems = [
    { key: "home", label: "Home", icon: Home },
    { key: "kelompok", label: "Tim", icon: Users },
    { key: "absen", label: "Absen", icon: QrCode, primary: true },
    { key: "leaderboard", label: "Rank", icon: Trophy },
    { key: "riwayat", label: "Riwayat", icon: History },
  ];

  const isHome = menu === "home";

  return (
    <div
      className={`min-h-[100dvh] bg-slate-100 text-slate-900 relative overflow-x-hidden flex flex-col lg:flex-row select-none transition ${
        isBlurred ? "blur-md brightness-75" : ""
      }`}
    >
      {/* ========== SIDEBAR ESPRESSO (LAPTOP & TV: lg+) ========== */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 2xl:w-80 bg-gradient-to-b from-[#1F1512] via-[#281B16] to-[#160E0B] text-white fixed inset-y-0 left-0 z-30 shadow-2xl border-r border-white/10">
        <div className="p-6 2xl:p-8 flex items-center gap-3 border-b border-white/10">
          <div className="w-11 h-11 2xl:w-14 2xl:h-14 rounded-2xl bg-[#E8C9A6] flex items-center justify-center shrink-0 shadow-md">
            <AppLogo />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg 2xl:text-2xl font-black tracking-tight leading-tight">Portal Siswa</h1>
            <p className="text-[11px] 2xl:text-sm text-[#E8C9A6]/85 truncate">Absensi & Akademik</p>
          </div>
        </div>

        <nav className="flex-1 p-4 2xl:p-6 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = menu === item.key || (item.key === "kelompok" && menu === "nilai_kelompok");
            return (
              <button
                key={item.key}
                onClick={() => navigateTo(item.key)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 2xl:py-4 rounded-2xl text-sm 2xl:text-lg font-bold transition-all duration-200 ${
                  active
                    ? "bg-[#E8C9A6] text-[#1F1512] shadow-lg"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.6 : 2} className="2xl:w-6 2xl:h-6" />
                <span>
                  {item.label === "Tim"
                    ? "Kelompok & Tim"
                    : item.label === "Rank"
                    ? "Leaderboard"
                    : item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 2xl:p-6 border-t border-white/10 space-y-2">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#E8C9A6]/20 text-[#E8C9A6] font-black text-xs flex items-center justify-center shrink-0">
              {lastSiswa ? getInitials(lastSiswa.nama_siswa) : <UserCheck size={16} />}
            </div>
            <div className="min-w-0">
              <p className="text-xs 2xl:text-sm font-bold truncate">{lastSiswa?.nama_siswa || "Belum Login"}</p>
              <p className="text-[10px] 2xl:text-xs text-[#E8C9A6]/75 truncate">
                {lastSiswa?.nama_kelas || "Scan QR untuk mulai"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* ========== MAIN SHELL ========== */}
      <div className="flex-1 lg:ml-64 2xl:ml-80 flex flex-col min-h-[100dvh] bg-[#F8FAFC]">
        <header
          className={`relative px-5 pt-5 ${
            isHome ? "pb-20 lg:pb-6" : "pb-5"
          } bg-gradient-to-br from-[#1F1512] via-[#2B1D18] to-[#3A261F] lg:bg-none lg:bg-white lg:border-b lg:border-slate-200 text-white lg:text-slate-900 transition-all duration-300`}
        >
          <div className="max-w-5xl 2xl:max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="lg:hidden w-11 h-11 rounded-2xl bg-[#E8C9A6] flex items-center justify-center shadow-md shrink-0">
                <AppLogo />
              </div>
              <div>
                <h1 className="text-lg lg:text-2xl 2xl:text-3xl font-extrabold tracking-tight leading-tight">
                  {menuMeta.title}
                </h1>
                <p className="text-[11px] lg:text-xs 2xl:text-sm text-[#E8C9A6]/90 lg:text-slate-500 font-medium mt-0.5">
                  {menuMeta.sub}
                </p>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full bg-emerald-500/20 lg:bg-emerald-50 border border-emerald-400/40 lg:border-emerald-200 text-emerald-300 lg:text-emerald-700 text-[10px] 2xl:text-xs font-extrabold tracking-wider flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              LIVE
            </span>
          </div>
        </header>

        <main
          className={`flex-1 w-full max-w-md md:max-w-3xl lg:max-w-5xl 2xl:max-w-7xl mx-auto px-4 md:px-6 lg:px-8 pb-28 lg:pb-12 ${
            isHome ? "-mt-14 lg:mt-6 relative z-10" : "pt-5 lg:pt-6"
          }`}
        >
          {fetchError && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-2">
              <span>{fetchError}</span>
              <button
                type="button"
                onClick={() => {
                  if (menu === "leaderboard") loadLeaderboard();
                  else if (menu === "kelompok" || menu === "nilai_kelompok") loadKelompokData();
                  else if (menu === "riwayat") loadRiwayatSaya(lastSiswa);
                  else loadKelas();
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {tabSwitching ? (
            <CoffeeBrewLoader label="Menyeduh halaman..." sub="Sebentar ya, lagi diaduk..." />
          ) : (
            <div className="animate-fade-up">
              {/* ========== HOME ========== */}
              {menu === "home" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 2xl:gap-6">
                  <div className="lg:col-span-7 space-y-4 2xl:space-y-6">
                    <div className="p-5 2xl:p-7 rounded-3xl bg-white border border-slate-200/80 shadow-[0_12px_32px_rgba(15,23,42,0.08)] space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="font-extrabold text-base 2xl:text-2xl text-slate-900 truncate">
                            {lastSiswa ? `Halo, ${lastSiswa.nama_siswa}` : "Selamat Datang!"}
                          </h2>
                          <p className="text-[11px] 2xl:text-sm text-slate-500 mt-0.5 truncate">
                            {lastSiswa
                              ? `${lastSiswa.nama_kelas} • NIS: ${lastSiswa.nis}`
                              : "Scan QR guru untuk memulai absensi"}
                          </p>
                        </div>
                        <div className="w-11 h-11 2xl:w-14 2xl:h-14 rounded-full bg-[#F5ECE1] border border-[#E6D5C3] text-[#3E2723] font-extrabold text-xs 2xl:text-base flex items-center justify-center shrink-0">
                          {lastSiswa ? getInitials(lastSiswa.nama_siswa) : <UserCheck size={18} />}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-3.5 border-t border-slate-100">
                        <button type="button" onClick={() => navigateTo("riwayat")} className="text-left group">
                          <span className="text-[11px] 2xl:text-sm font-semibold text-slate-500 block">Total Poin</span>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span className="text-2xl 2xl:text-4xl font-black text-slate-900 tabular-nums group-hover:text-[#8C6239] transition">
                              {riwayatData?.total_nilai ?? 0}
                            </span>
                            <span className="text-xs 2xl:text-base font-bold text-slate-400">pts</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (lastSiswa) setSelectedKelas(String(lastSiswa.id_kelas));
                            setRankScope("kelas");
                            navigateTo("leaderboard");
                          }}
                          className="text-left pl-4 border-l border-slate-100 group"
                        >
                          <span className="text-[11px] 2xl:text-sm font-semibold text-slate-500 block">Rank Kelas</span>
                          <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className="text-2xl 2xl:text-4xl font-black text-[#A06B3E] tabular-nums">
                              {myRank.kelas ? `#${myRank.kelas}` : "-"}
                            </span>
                            <span className="text-[11px] 2xl:text-sm font-medium text-slate-400">
                              / {myRank.totalKelas || "-"} siswa
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() => navigateTo("absen")}
                      className="w-full p-4 2xl:p-6 rounded-2xl 2xl:rounded-3xl bg-gradient-to-r from-[#231713] via-[#35231C] to-[#4A3228] text-white flex items-center justify-between shadow-[0_10px_24px_rgba(31,21,18,0.22)] active:scale-[0.98] transition"
                    >
                      <div className="text-left">
                        <span className="text-[10px] 2xl:text-xs font-bold uppercase tracking-wider text-[#E8C9A6] block">
                          Lakukan Absen
                        </span>
                        <span className="text-sm 2xl:text-xl font-extrabold block mt-0.5">
                          Scan QR Guru Sekarang
                        </span>
                        <span className="text-[11px] 2xl:text-sm text-white/70 block">
                          Verifikasi kehadiran & foto selfie
                        </span>
                      </div>
                      <div className="w-12 h-12 2xl:w-16 2xl:h-16 rounded-xl 2xl:rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                        <QrCode size={24} className="text-[#E8C9A6] 2xl:w-8 2xl:h-8" />
                      </div>
                    </button>

                    <div className="p-4 2xl:p-6 rounded-2xl 2xl:rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-3">
                      <h3 className="text-xs 2xl:text-base font-extrabold text-slate-800">Ringkasan Kehadiran</h3>
                      <div className="grid grid-cols-4 gap-2 2xl:gap-3 text-center">
                        {[
                          { label: "Hadir", val: riwayatData?.summary?.HADIR || 0, cls: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
                          { label: "Izin", val: riwayatData?.summary?.IZIN || 0, cls: "bg-sky-50 text-sky-700 border-sky-200/70" },
                          { label: "Sakit", val: riwayatData?.summary?.SAKIT || 0, cls: "bg-amber-50 text-amber-700 border-amber-200/70" },
                          { label: "Alfa", val: (riwayatData?.summary?.["TIDAK HADIR"] || 0) + (riwayatData?.summary?.ALFA || 0), cls: "bg-rose-50 text-rose-700 border-rose-200/70" },
                        ].map((s) => (
                          <div key={s.label} className={`py-2.5 2xl:py-3.5 px-1 rounded-xl border ${s.cls}`}>
                            <span className="text-sm 2xl:text-2xl font-black block leading-none tabular-nums">{s.val}</span>
                            <span className="text-[10px] 2xl:text-xs font-bold mt-1 block">{s.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-4 2xl:space-y-6">
                    <div className="space-y-2.5">
                      <h3 className="text-xs 2xl:text-base font-extrabold text-slate-800 px-1">Menu Utama</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => navigateTo("kelompok")}
                          className="p-3.5 2xl:p-5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/80 shadow-sm flex items-center gap-3 text-left active:scale-[0.98] transition"
                        >
                          <div className="w-10 h-10 rounded-xl bg-[#F5ECE1] text-[#3E2723] flex items-center justify-center shrink-0">
                            <Users size={19} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs 2xl:text-sm text-slate-900 truncate">Daftar Tim</h4>
                            <p className="text-[10px] 2xl:text-xs text-slate-500 truncate">Anggota tugas</p>
                          </div>
                        </button>

                        <button
                          onClick={() => navigateTo("nilai_kelompok")}
                          className="p-3.5 2xl:p-5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200/80 shadow-sm flex items-center gap-3 text-left active:scale-[0.98] transition"
                        >
                          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                            <Award size={19} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs 2xl:text-sm text-slate-900 truncate">Nilai Tim</h4>
                            <p className="text-[10px] 2xl:text-xs text-slate-500 truncate">Podium kelompok</p>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-xs 2xl:text-base font-extrabold text-slate-800">Aktivitas Terbaru</h3>
                        <button onClick={() => navigateTo("riwayat")} className="text-[11px] 2xl:text-xs font-bold text-[#8C6239]">
                          Lihat Semua
                        </button>
                      </div>
                      {(riwayatData?.nilai || []).length > 0 ? (
                        <div className="space-y-2">
                          {riwayatData.nilai.slice(0, 4).map((n, i) => (
                            <div
                              key={i}
                              className="p-3.5 2xl:p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                  <FileText size={16} />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs 2xl:text-sm font-bold text-slate-900 truncate">
                                    {n.keterangan || "Penilaian Tugas"}
                                  </p>
                                  <p className="text-[10px] 2xl:text-xs text-slate-500">{n.tanggal}</p>
                                </div>
                              </div>
                              <span className="text-xs 2xl:text-sm font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg shrink-0">
                                +{safeNum(n.nilai)} pts
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-5 rounded-2xl bg-white border border-dashed border-slate-300 text-center text-xs 2xl:text-sm text-slate-500">
                          Belum ada aktivitas nilai terbaru.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* DROPDOWN KELAS */}
              {(menu === "leaderboard" || menu === "kelompok" || menu === "nilai_kelompok") && (
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div className="w-full sm:w-64">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      Kelas Aktif
                    </label>
                    <select
                      value={selectedKelas}
                      onChange={(e) => setSelectedKelas(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[#C8A27A]"
                    >
                      {daftarKelas.map((k) => (
                        <option key={k.id_kelas} value={k.id_kelas}>
                          {k.nama_kelas} ({k.tahun_ajaran})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => (menu === "leaderboard" ? loadLeaderboard() : loadKelompokData())}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm text-xs font-bold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
                  >
                    <RefreshCw size={14} className={loadingData ? "animate-spin" : ""} /> Muat Ulang
                  </button>
                </div>
              )}

              {/* ========== KELOMPOK ========== */}
              {menu === "kelompok" && (
                <div className="space-y-4">
                  <div className="flex max-w-xs rounded-2xl bg-slate-200/80 p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => navigateTo("kelompok")}
                      className="flex-1 py-2 rounded-xl bg-white text-slate-900 shadow-sm transition"
                    >
                      Daftar Tim
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo("nilai_kelompok")}
                      className="flex-1 py-2 rounded-xl text-slate-500 hover:text-slate-700 transition"
                    >
                      Nilai Tim
                    </button>
                  </div>

                  {loadingData ? (
                    <>
                      <CoffeeBrewLoader label="Menyeduh data kelompok..." />
                      <SkeletonList count={4} />
                    </>
                  ) : !selectedTugasMenuSiswa ? (
                    daftarTugasMenuSiswa.length === 0 ? (
                      <div className="py-14 px-6 text-center rounded-3xl bg-white border border-dashed border-slate-300 space-y-3 max-w-xl">
                        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F5ECE1] text-[#3E2723] flex items-center justify-center">
                          <Users size={28} />
                        </div>
                        <h3 className="font-bold text-sm 2xl:text-base text-slate-800">
                          Belum Ada Kelompok di Kelas Ini
                        </h3>
                        <p className="text-xs 2xl:text-sm text-slate-500">
                          Data kelompok untuk kelas yang dipilih belum tersedia di database.
                        </p>
                        <button
                          type="button"
                          onClick={loadKelompokData}
                          className="px-4 py-2 rounded-xl bg-[#1F1512] text-white text-xs font-bold shadow-sm hover:opacity-90 active:scale-95 transition"
                        >
                          Muat Ulang Data
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {daftarTugasMenuSiswa.map((t) => (
                          <button
                            key={t.nama_tugas}
                            type="button"
                            onClick={() => setSelectedTugasMenuSiswa(t.nama_tugas)}
                            className="text-left p-5 rounded-3xl bg-white hover:bg-[#FAF7F2] border border-slate-200 shadow-sm flex items-center justify-between gap-3 active:scale-[0.98] transition"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-12 h-12 rounded-2xl bg-[#F5ECE1] text-[#3E2723] flex items-center justify-center shrink-0">
                                <FolderOpen size={22} />
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-extrabold text-sm 2xl:text-base text-slate-900 truncate">
                                  {t.nama_tugas}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">{t.jumlah_kelompok} kelompok aktif</p>
                              </div>
                            </div>
                            <ChevronRight size={18} className="text-slate-400 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTugasMenuSiswa(null);
                            setSearchKelompok("");
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 text-xs font-semibold"
                        >
                          <ArrowLeft size={14} /> Daftar Tugas
                        </button>
                        <span className="text-xs font-bold text-slate-700 truncate">{selectedTugasMenuSiswa}</span>
                      </div>
                      <div className="relative max-w-sm">
                        <Search size={14} className="absolute left-3.5 top-3 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Cari nama kamu atau kelompok..."
                          value={searchKelompok}
                          onChange={(e) => setSearchKelompok(sanitizeSearch(e.target.value))}
                          className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm text-xs text-slate-800 outline-none focus:ring-2 focus:ring-[#C8A27A]"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {kelompokDalamTugasSiswa.map((k) => {
                          const detail = getKelompokDetailById(k.id_kelompok);
                          return (
                            <button
                              key={k.id_kelompok}
                              type="button"
                              onClick={() => setActiveKelompokModal(detail)}
                              className="text-left p-4 rounded-3xl bg-white hover:border-[#C8A27A] border border-slate-200 shadow-sm space-y-3 active:scale-[0.98] transition"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-extrabold text-sm text-slate-900">{detail.nama_kelompok}</h3>
                                <span className="px-2.5 py-1 rounded-xl bg-[#F5ECE1] text-[#3E2723] font-black text-xs shrink-0">
                                  {detail.total_nilai} pts
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-2">
                                {detail.anggota.map((a) => a.nama).join(", ")}
                              </p>
                              <div className="flex items-center -space-x-2 pt-1">
                                {detail.anggota.slice(0, 4).map((a) => (
                                  <div
                                    key={a.id}
                                    className="w-7 h-7 rounded-full bg-[#1F1512] text-[#E8C9A6] text-[10px] font-bold flex items-center justify-center ring-2 ring-white"
                                  >
                                    {getInitials(a.nama)}
                                  </div>
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ========== NILAI KELOMPOK ========== */}
              {menu === "nilai_kelompok" && (
                <div className="space-y-4">
                  <div className="flex max-w-xs rounded-2xl bg-slate-200/80 p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => navigateTo("kelompok")}
                      className="flex-1 py-2 rounded-xl text-slate-500 hover:text-slate-700 transition"
                    >
                      Daftar Tim
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo("nilai_kelompok")}
                      className="flex-1 py-2 rounded-xl bg-white text-slate-900 shadow-sm transition"
                    >
                      Nilai Tim
                    </button>
                  </div>

                  <div className="max-w-sm p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                      <ClipboardList size={13} /> Pilih Tugas
                    </label>
                    <select
                      value={selectedTugasKelompok}
                      onChange={(e) => setSelectedTugasKelompok(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[#C8A27A]"
                    >
                      <option value="ALL">Semua Tugas</option>
                      {daftarTugasKelompok.map((tugas) => (
                        <option key={tugas} value={tugas}>
                          {tugas}
                        </option>
                      ))}
                    </select>
                  </div>

                  {loadingData ? (
                    <>
                      <CoffeeBrewLoader label="Meracik podium kelompok..." />
                      <SkeletonList count={4} />
                    </>
                  ) : leaderboardKelompok.length === 0 ? (
                    <div className="py-12 px-6 text-center rounded-3xl bg-white border border-dashed border-slate-300 text-xs text-slate-500">
                      Belum ada nilai kelompok di kelas ini.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                      <div className="lg:col-span-5">
                        <PodiumTop3
                          items={leaderboardKelompok.slice(0, 3)}
                          type="kelompok"
                          onSelect={(item) => setActiveKelompokModal(getKelompokDetailById(item.id_kelompok))}
                        />
                      </div>
                      <div className="lg:col-span-7 space-y-2.5">
                        {leaderboardKelompok.slice(3).map((row, idx) => (
                          <button
                            key={row.id_kelompok}
                            type="button"
                            onClick={() => setActiveKelompokModal(getKelompokDetailById(row.id_kelompok))}
                            className="w-full text-left px-4 py-3.5 rounded-2xl border bg-white border-slate-200 shadow-sm flex items-center justify-between active:scale-[0.98] transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-black w-7 text-center text-slate-400">#{idx + 4}</span>
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase text-[#8C6239] block truncate">
                                  {row.nama_tugas}
                                </span>
                                <p className="font-bold text-slate-900 text-sm truncate">{row.nama_kelompok}</p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 font-bold text-sm">
                              {row.total_nilai}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ========== LEADERBOARD ========== */}
              {menu === "leaderboard" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex w-full max-w-xs rounded-2xl bg-slate-200/80 p-1 text-xs font-bold">
                      <button
                        onClick={() => setRankScope("kelas")}
                        className={`flex-1 py-2 rounded-xl transition ${rankScope === "kelas" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                      >
                        Per Kelas
                      </button>
                      <button
                        onClick={() => setRankScope("semua")}
                        className={`flex-1 py-2 rounded-xl transition ${rankScope === "semua" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                      >
                        Semua Kelas
                      </button>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search size={14} className="absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Cari nama siswa..."
                        value={searchRank}
                        onChange={(e) => setSearchRank(sanitizeSearch(e.target.value))}
                        className="w-full pl-9 pr-3 py-2 rounded-2xl bg-white border border-slate-200 shadow-sm text-xs outline-none focus:ring-2 focus:ring-[#C8A27A]"
                      />
                    </div>
                  </div>

                  {loadingData ? (
                    <>
                      <CoffeeBrewLoader label="Mengaduk peringkat siswa..." />
                      <SkeletonList count={4} />
                    </>
                  ) : leaderboard.length === 0 ? (
                    <div className="py-12 px-6 text-center rounded-3xl bg-white border border-dashed border-slate-300 text-xs text-slate-500">
                      Belum ada data nilai siswa.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                      <div className="lg:col-span-5">
                        <PodiumTop3 items={leaderboard.slice(0, 3)} type="siswa" />
                      </div>
                      <div className="lg:col-span-7 space-y-2">
                        {leaderboard.slice(3).map((row, idx) => (
                          <div
                            key={`${row.id_kelas}-${row.id_siswa}`}
                            className="px-4 py-3 rounded-2xl border bg-white border-slate-200 shadow-sm flex items-center justify-between text-xs 2xl:text-base"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-black w-7 text-center text-slate-400 shrink-0">#{idx + 4}</span>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate">{row.nama_siswa}</p>
                                <p className="text-[11px] text-slate-500">
                                  {rankScope === "semua" ? `${row.nama_kelas} • ` : ""}
                                  {row.jumlah_tugas} penilaian
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 font-bold">
                              {row.total_nilai}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ========== RIWAYAT ========== */}
              {menu === "riwayat" && (
                <div className="max-w-2xl space-y-4">
                  {!lastSiswa ? (
                    <div className="py-12 px-6 text-center rounded-3xl bg-white border border-dashed border-slate-300 space-y-3">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
                        <History size={28} />
                      </div>
                      <h3 className="font-bold text-sm text-slate-800">Belum Ada Riwayat</h3>
                      <p className="text-xs text-slate-500">Lakukan absensi minimal 1 kali di perangkat ini agar riwayat tersimpan.</p>
                      <button
                        onClick={() => navigateTo("absen")}
                        className="px-4 py-2.5 rounded-xl bg-[#1F1512] text-white text-xs font-bold shadow-md"
                      >
                        Scan QR Sekarang
                      </button>
                    </div>
                  ) : loadingData ? (
                    <>
                      <CoffeeBrewLoader label="Menyeduh riwayat kamu..." />
                      <SkeletonList count={4} />
                    </>
                  ) : (
                    <>
                      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
                        <div>
                          <h2 className="font-extrabold text-slate-900 text-base">{lastSiswa.nama_siswa}</h2>
                          <p className="text-xs text-slate-500">
                            {lastSiswa.nama_kelas} • NIS: {lastSiswa.nis}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-3xl font-black text-slate-900">{riwayatData?.total_nilai ?? 0}</span>
                          <span className="text-xs font-bold text-slate-400 block">total poin</span>
                        </div>
                      </div>
                      {(riwayatData?.nilai || []).length === 0 ? (
                        <div className="p-6 rounded-2xl bg-white border border-dashed border-slate-300 text-center text-xs text-slate-500">
                          Belum ada nilai masuk.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {riwayatData.nilai.map((n, i) => (
                            <div
                              key={i}
                              className="px-4 py-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between text-xs"
                            >
                              <div className="min-w-0 pr-2 flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                  <TrendingUp size={15} />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-800 truncate">{n.keterangan || "Tugas"}</p>
                                  <p className="text-[10px] text-slate-500">{n.tanggal}</p>
                                </div>
                              </div>
                              <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-bold shrink-0">
                                +{safeNum(n.nilai)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* ========== ABSEN QR ========== */}
              {menu === "absen" && (
                <div className="max-w-md mx-auto space-y-4">
                  {step === "scan" && (
                    <div className="space-y-4">
                      <div className="relative rounded-3xl overflow-hidden bg-white border-2 border-dashed border-slate-300 min-h-[280px] flex flex-col items-center justify-center p-4 shadow-sm">
                        {scanning ? (
                          <div id="qr-reader" className="w-full rounded-2xl overflow-hidden" />
                        ) : (
                          <div className="relative w-48 h-48 flex flex-col items-center justify-center">
                            <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#1F1512] rounded-tl-xl" />
                            <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#1F1512] rounded-tr-xl" />
                            <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#1F1512] rounded-bl-xl" />
                            <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#1F1512] rounded-br-xl" />
                            <div className="w-16 h-16 rounded-2xl bg-[#F5ECE1] flex items-center justify-center shadow-sm">
                              <QrCode size={34} className="text-[#1F1512]" />
                            </div>
                            <p className="text-[11px] font-medium text-slate-500 mt-3 text-center px-2">
                              Arahkan kamera ke QR Code guru
                            </p>
                          </div>
                        )}
                      </div>
                      {scanError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                          {scanError}
                        </div>
                      )}
                      {!scanning ? (
                        <button
                          onClick={startScanner}
                          className="w-full py-3.5 rounded-2xl bg-[#1F1512] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition"
                        >
                          <Camera size={18} /> Buka Kamera & Scan QR
                        </button>
                      ) : (
                        <button
                          onClick={stopScanner}
                          className="w-full py-3 rounded-2xl bg-slate-200 text-slate-800 font-semibold text-sm"
                        >
                          Tutup Kamera
                        </button>
                      )}
                      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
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
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600"
                        >
                          <ArrowLeft size={14} /> Scan ulang
                        </button>
                        <span className="px-2.5 py-1 rounded-full bg-[#F5ECE1] text-[#3E2723] text-[11px] font-bold">
                          {qrData?.nama_kelas || qrData?.id_kelas}
                        </span>
                      </div>
                      <select
                        value={selectedSiswaId}
                        onChange={(e) => setSelectedSiswaId(e.target.value)}
                        required
                        className="w-full px-3.5 py-3 rounded-2xl bg-white border border-slate-200 shadow-sm text-sm font-medium outline-none focus:ring-2 focus:ring-[#C8A27A]"
                      >
                        <option value="">-- Pilih nama kamu --</option>
                        {daftarSiswaAbsen.map((s) => (
                          <option key={s.id_siswa} value={s.id_siswa}>
                            {s.nama_siswa} ({s.nis})
                          </option>
                        ))}
                      </select>
                      <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                        {fotoBase64 ? (
                          <img src={fotoBase64} alt="Selfie" className="w-full object-cover" />
                        ) : cameraActive ? (
                          <video ref={videoRef} autoPlay playsInline muted className="w-full object-cover scale-x-[-1]" />
                        ) : (
                          <div className="py-12 text-center text-xs text-slate-400">Kamera depan belum aktif</div>
                        )}
                      </div>
                      <canvas ref={canvasRef} className="hidden" />
                      <div className="flex gap-2">
                        {!cameraActive && !fotoBase64 && (
                          <button
                            type="button"
                            onClick={startCamera}
                            className="w-full py-2.5 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 text-xs font-semibold"
                          >
                            Aktifkan Kamera Depan
                          </button>
                        )}
                        {cameraActive && (
                          <button
                            type="button"
                            onClick={captureSelfie}
                            className="w-full py-2.5 rounded-xl bg-[#1F1512] text-white text-xs font-bold shadow-md"
                          >
                            Jepret Selfie
                          </button>
                        )}
                        {fotoBase64 && (
                          <button
                            type="button"
                            onClick={() => {
                              setFotoBase64("");
                              startCamera();
                            }}
                            className="w-full py-2.5 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 text-xs font-semibold"
                          >
                            Foto Ulang
                          </button>
                        )}
                      </div>
                      {submitting ? (
                        <CoffeeBrewLoader label="Mengunggah foto & absen..." sub="Menyeduh kehadiran kamu" />
                      ) : (
                        <button
                          type="submit"
                          disabled={!selectedSiswaId || !fotoBase64}
                          className="w-full py-3.5 rounded-2xl bg-[#1F1512] disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
                        >
                          <Send size={16} /> Kirim Absensi Sekarang
                        </button>
                      )}
                    </form>
                  )}

                  {step === "success" && (
                    <div className="text-center py-6 space-y-4">
                      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50">
                        <CheckCircle2 size={42} />
                      </div>
                      <h2 className="text-xl font-extrabold text-slate-900">Absensi Berhasil!</h2>
                      <p className="text-xs text-slate-500">
                        {successInfo?.nama_siswa} • {successInfo?.jam}
                      </p>
                      <button
                        onClick={() => navigateTo("riwayat")}
                        className="w-full py-3 rounded-2xl bg-[#1F1512] text-white text-xs font-bold"
                      >
                        Lihat Riwayat & Nilai Saya
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ========== BOTTOM NAVBAR (iPhone / Android / Tablet: < lg) ========== */}
      <nav className="lg:hidden fixed bottom-0 md:bottom-4 left-1/2 -translate-x-1/2 w-full md:w-[440px] z-40 bg-[#1F1512] text-white/75 border-t md:border border-white/10 px-2 pb-[max(10px,env(safe-area-inset-bottom))] md:pb-2 md:pt-1 flex items-center justify-around md:rounded-3xl shadow-[0_-8px_28px_rgba(15,23,42,0.2)] md:shadow-2xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = menu === item.key || (item.key === "kelompok" && menu === "nilai_kelompok");
          if (item.primary) {
            return (
              <button
                key={item.key}
                onClick={() => navigateTo(item.key)}
                className="relative flex flex-col items-center -mt-6 pt-1 active:scale-90 transition-transform duration-200"
              >
                <div className="w-13 h-13 p-3.5 rounded-2xl bg-[#E8C9A6] text-[#1F1512] flex items-center justify-center border-[4px] border-[#1F1512] shadow-[0_8px_20px_rgba(232,201,166,0.35)]">
                  <Icon size={22} strokeWidth={2.6} />
                </div>
                <span className={`text-[10px] font-bold mt-1 ${active ? "text-[#E8C9A6]" : "text-white/70"}`}>
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.key}
              onClick={() => navigateTo(item.key)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-2 transition-all duration-200 active:scale-95 ${
                active ? "text-[#E8C9A6]" : "text-white/60 hover:text-white"
              }`}
            >
              {isIOS ? (
                <>
                  {active && (
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b-full bg-[#E8C9A6]" />
                  )}
                  <Icon size={19} strokeWidth={active ? 2.5 : 2} />
                </>
              ) : (
                <div
                  className={`px-3.5 py-1 rounded-full transition-colors ${
                    active ? "bg-[#E8C9A6] text-[#1F1512]" : "bg-transparent"
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.6 : 2} />
                </div>
              )}
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ========== MODAL DETAIL KELOMPOK ========== */}
      {activeKelompokModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveKelompokModal(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#1F1512] text-white flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">{activeKelompokModal.nama_kelompok}</h2>
                <p className="text-xs text-[#E8C9A6]">{activeKelompokModal.nama_tugas}</p>
              </div>
              <button
                onClick={() => setActiveKelompokModal(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 transition"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-5 overflow-y-auto">
              <div className="p-4 rounded-2xl bg-[#F5ECE1] border border-[#E6D5C3] flex items-center justify-between">
                <span className="text-xs uppercase text-[#8C6239] font-bold">Total Nilai</span>
                <span className="text-3xl font-extrabold text-[#1F1512]">{activeKelompokModal.total_nilai}</span>
              </div>
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase text-slate-400">Anggota Kelompok</h4>
                {activeKelompokModal.anggota.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="w-8 h-8 rounded-full bg-[#F5ECE1] text-[#3E2723] text-xs font-bold flex items-center justify-center shrink-0">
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
                <h4 className="text-[11px] font-bold uppercase text-slate-400">Riwayat Nilai</h4>
                {activeKelompokModal.riwayat.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-3">Belum ada riwayat nilai.</p>
                ) : (
                  activeKelompokModal.riwayat.map((r, i) => (
                    <div key={i} className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                          <FileText size={12} className="text-[#8C6239]" />
                          {r.keterangan || activeKelompokModal.nama_tugas}
                        </p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Calendar size={11} /> {r.tanggal || "-"}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-sm">
                        +{safeNum(r.nilai)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}