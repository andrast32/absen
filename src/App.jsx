import { useState, useEffect, useRef } from "react";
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
  Sparkles,
  ChevronRight,
  Calendar,
  FileText,
  ClipboardList,
  FolderOpen,
  History,
  Search,
  Crown,
} from "lucide-react";

const SCRIPT_URL = (import.meta.env.VITE_SCRIPT_URL || "").trim();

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

function SkeletonList({ count = 4 }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-16 rounded-2xl bg-white border border-slate-100 shadow-sm px-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3 w-2/3">
            <div className="w-10 h-10 rounded-xl bg-slate-200/80 shrink-0" />
            <div className="space-y-2 w-full">
              <div className="h-3 bg-slate-200/90 rounded-full w-3/4" />
              <div className="h-2.5 bg-slate-100 rounded-full w-1/2" />
            </div>
          </div>
          <div className="w-11 h-7 rounded-xl bg-slate-200/80" />
        </div>
      ))}
    </div>
  );
}

function TabTransitionSkeleton({ menu }) {
  if (menu === "home") {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 rounded-3xl bg-slate-200/80 shadow-sm p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-slate-300/70" />
              <div className="space-y-2">
                <div className="h-2.5 w-20 bg-slate-300/70 rounded-full" />
                <div className="h-3.5 w-32 bg-slate-300/80 rounded-full" />
              </div>
            </div>
            <div className="w-16 h-11 rounded-xl bg-slate-300/70" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-11 rounded-xl bg-slate-300/60" />
            <div className="h-11 rounded-xl bg-slate-300/60" />
          </div>
        </div>
        <div className="h-20 rounded-2xl bg-indigo-100/80 shadow-sm" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-28 rounded-2xl bg-slate-200/70" />
          <div className="h-28 rounded-2xl bg-slate-200/70" />
          <div className="col-span-2 h-18 rounded-2xl bg-slate-200/70 py-8" />
        </div>
      </div>
    );
  }

  if (menu === "leaderboard" || menu === "nilai_kelompok") {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-11 rounded-xl bg-slate-200/70" />
        <div className="h-44 rounded-3xl bg-slate-200/70 p-4 flex items-end gap-3">
          <div className="flex-1 h-24 rounded-t-2xl bg-slate-300/70" />
          <div className="flex-1 h-32 rounded-t-2xl bg-slate-300/90" />
          <div className="flex-1 h-20 rounded-t-2xl bg-slate-300/70" />
        </div>
        <SkeletonList count={4} />
      </div>
    );
  }

  if (menu === "absen") {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-[270px] rounded-3xl bg-slate-200/70 border-2 border-dashed border-slate-300/80" />
        <div className="h-12 rounded-2xl bg-indigo-200/70" />
        <div className="h-4 w-48 mx-auto rounded-full bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-24 rounded-2xl bg-indigo-100/80" />
      <SkeletonList count={4} />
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
    const sub =
      type === "siswa" ? `${item.jumlah_tugas} penilaian` : item.nama_tugas;

    const styles = {
      1: {
        avatar:
          "bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 ring-4 ring-amber-200/90 w-14 h-14 text-sm shadow-[0_8px_20px_rgba(245,158,11,0.35)]",
        bar: "bg-gradient-to-t from-amber-500 to-amber-400 text-white h-20 shadow-[0_-4px_16px_rgba(245,158,11,0.25)]",
        badge: "bg-amber-100 text-amber-700 shadow-sm",
      },
      2: {
        avatar:
          "bg-gradient-to-br from-slate-200 to-slate-400 text-slate-800 ring-4 ring-slate-100 w-12 h-12 text-xs shadow-md",
        bar: "bg-gradient-to-t from-slate-400 to-slate-300 text-white h-14",
        badge: "bg-slate-100 text-slate-700 shadow-sm",
      },
      3: {
        avatar:
          "bg-gradient-to-br from-orange-200 to-orange-400 text-orange-950 ring-4 ring-orange-100 w-12 h-12 text-xs shadow-md",
        bar: "bg-gradient-to-t from-orange-400 to-orange-300 text-white h-11",
        badge: "bg-orange-100 text-orange-700 shadow-sm",
      },
    }[rank];

    return (
      <button
        type="button"
        onClick={() => onSelect && onSelect(item)}
        className={`flex-1 flex flex-col items-center justify-end min-w-0 ${
          onSelect ? "active:scale-95 transition" : "cursor-default"
        }`}
      >
        {isFirst && (
          <Crown
            size={18}
            className="text-amber-500 fill-amber-400 mb-1 drop-shadow-[0_2px_6px_rgba(245,158,11,0.5)] animate-bounce"
          />
        )}
        <div
          className={`rounded-full font-extrabold flex items-center justify-center ${styles.avatar}`}
        >
          {getInitials(label)}
        </div>
        <p className="text-[11px] font-bold text-slate-800 mt-1.5 truncate max-w-full px-1">
          {label}
        </p>
        <p className="text-[9px] text-slate-400 truncate max-w-full px-1 mb-1">
          {sub}
        </p>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold mb-1.5 ${styles.badge}`}
        >
          {item.total_nilai} pts
        </span>
        <div
          className={`w-full rounded-t-2xl flex items-start justify-center pt-2 font-black text-base ${styles.bar}`}
        >
          #{rank}
        </div>
      </button>
    );
  };

  return (
    <div className="pt-4 px-2 pb-1 bg-gradient-to-b from-indigo-50/80 via-white to-slate-50/70 border border-indigo-100/90 rounded-3xl flex items-end gap-2 shadow-[0_12px_30px_rgba(79,70,229,0.08)]">
      {renderSlot(top2, 2)}
      {renderSlot(top1, 1)}
      {renderSlot(top3, 3)}
    </div>
  );
}

export default function App() {
  const [menu, setMenu] = useState("home");
  const [tabSwitching, setTabSwitching] = useState(false);
  const [isBlurred, setIsBlurred] = useState(false);
  const tabTimerRef = useRef(null);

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

  const [lastSiswa, setLastSiswa] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("siswa_last_profile") || "null");
    } catch {
      return null;
    }
  });
  const [riwayatData, setRiwayatData] = useState(null);
  const [myRank, setMyRank] = useState({
    kelas: null,
    totalKelas: 0,
    all: null,
    totalAll: 0,
  });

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

  async function loadKelas() {
    try {
      const res = await safeFetch(`${SCRIPT_URL}?action=get_kelas`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setDaftarKelas(list);
      if (list.length > 0 && !selectedKelas) {
        setSelectedKelas(String(list[0].id_kelas));
      }
    } catch {}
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

  async function loadMyRank(profile = lastSiswa) {
    if (!profile) return;
    try {
      const [resNilai, resSiswa] = await Promise.all([
        safeFetch(`${SCRIPT_URL}?action=get_nilai&id_kelas=ALL`),
        safeFetch(`${SCRIPT_URL}?action=get_siswa`),
      ]);
      const [dNilai, dSiswa] = await Promise.all([
        resNilai.json(),
        resSiswa.json(),
      ]);
      const nList = Array.isArray(dNilai) ? dNilai : [];
      const sList = Array.isArray(dSiswa) ? dSiswa : [];

      const nMap = nList.reduce((acc, item) => {
        const key = `${String(item.id_kelas || "").trim()}-${String(
          item.id_siswa || ""
        ).trim()}`;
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
        .sort(
          (a, b) =>
            b.total - a.total || a.nama_siswa.localeCompare(b.nama_siswa)
        );

      const pId = String(profile.id_siswa || "").trim();
      const pKelas = String(profile.id_kelas || "").trim();
      const pNis = String(profile.nis || "").trim();
      const pNama = String(profile.nama_siswa || "").trim().toLowerCase();

      let idxAll = rankedAll.findIndex(
        (r) => r.id_siswa === pId && r.id_kelas === pKelas
      );
      if (idxAll === -1 && pNis && pNis !== "-") {
        idxAll = rankedAll.findIndex((r) => r.nis === pNis);
      }
      if (idxAll === -1 && pNama) {
        idxAll = rankedAll.findIndex(
          (r) => r.nama_siswa.toLowerCase() === pNama
        );
      }

      const targetKelas =
        idxAll !== -1 ? rankedAll[idxAll].id_kelas : pKelas;
      const rankedKelas = rankedAll.filter((r) => r.id_kelas === targetKelas);
      const idxKelas =
        idxAll !== -1
          ? rankedKelas.findIndex(
              (r) => r.id_siswa === rankedAll[idxAll].id_siswa
            )
          : -1;

      setMyRank({
        kelas: idxKelas !== -1 ? idxKelas + 1 : null,
        totalKelas: rankedKelas.length,
        all: idxAll !== -1 ? idxAll + 1 : null,
        totalAll: rankedAll.length,
      });
    } catch {}
  }

  async function loadRiwayatSaya(profile = lastSiswa) {
    if (!profile?.id_siswa) return;
    setLoadingData(true);
    try {
      const res = await safeFetch(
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
          : `${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(
              selectedKelas
            )}`;

      const [resNilai, resSiswa] = await Promise.all([
        safeFetch(
          `${SCRIPT_URL}?action=get_nilai&id_kelas=${encodeURIComponent(target)}`
        ),
        safeFetch(siswaUrl),
      ]);
      const [dNilai, dSiswa] = await Promise.all([
        resNilai.json(),
        resSiswa.json(),
      ]);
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
        safeFetch(
          `${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(
            selectedKelas
          )}`
        ),
        safeFetch(
          `${SCRIPT_URL}?action=get_kelompok&id_kelas=${encodeURIComponent(
            selectedKelas
          )}`
        ),
        safeFetch(
          `${SCRIPT_URL}?action=get_nilai_kelompok&id_kelas=${encodeURIComponent(
            selectedKelas
          )}`
        ),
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
          `Kamera gagal dibuka: ${
            err?.message || err || "Pastikan izin kamera aktif."
          }`
        );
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
        throw new Error("QR Code tidak valid.");
      }
      if (parsed.exp && Date.now() > Number(parsed.exp)) {
        Swal.fire({
          icon: "error",
          title: "QR Kedaluwarsa",
          text: "Scan QR terbaru di layar guru.",
        });
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      const [resSesi, resSiswa, resAbsen] = await Promise.all([
        safeFetch(
          `${SCRIPT_URL}?action=get_sesi&id_kelas=${encodeURIComponent(
            parsed.id_kelas
          )}`
        ),
        safeFetch(
          `${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(
            parsed.id_kelas
          )}`
        ),
        safeFetch(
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
        Swal.fire({
          icon: "error",
          title: "Kelas Berakhir",
          text: "Sesi absensi sudah ditutup.",
        });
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
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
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
    const height =
      Math.round((video.videoHeight / video.videoWidth) * width) || 360;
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

    if (
      !fotoBase64.startsWith("data:image/jpeg;base64,") ||
      fotoBase64.length > 700000
    ) {
      Swal.fire({
        icon: "error",
        title: "Foto Terlalu Besar",
        text: "Silakan foto ulang dengan jarak normal.",
      });
      return;
    }

    const now = new Date();
    const tanggal = now.toISOString().split("T")[0];
    const jam = now.toTimeString().slice(0, 5);
    const siswaObj = daftarSiswaAbsen.find(
      (s) => String(s.id_siswa) === String(selectedSiswaId)
    );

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
          tanggal,
          jam,
          foto_base64: fotoBase64,
        }),
      });
      const result = await res.json();
      if (result.status !== "success") {
        Swal.fire({
          icon: "error",
          title: "Gagal Absen",
          text: result.message,
        });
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
      loadRiwayatSaya(profile);
      loadMyRank(profile);
      localStorage.setItem(
        `absen_lock_${qrData.session_id}_${activeUnlockKey}`,
        "done"
      );
      setSuccessInfo({ ...profile, tanggal, jam });
      setStep("success");
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: err?.name === "AbortError" ? "Waktu Habis" : "Koneksi bermasalah",
        text: "Coba kirim ulang beberapa saat lagi.",
      });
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
    if (target === "home" && lastSiswa) {
      loadMyRank(lastSiswa);
    }
    setSelectedTugasMenuSiswa(null);
    setActiveKelompokModal(null);

    if (tabTimerRef.current) clearTimeout(tabTimerRef.current);
    setMenu(target);
    setTabSwitching(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    tabTimerRef.current = setTimeout(() => {
      setTabSwitching(false);
    }, 260);
  }

  const siswaById = Object.fromEntries(
    siswaKelas.map((s) => [String(s.id_siswa), s])
  );

  const daftarTugasKelompok = Array.from(
    new Set(
      kelompokList
        .map((k) => parseTugasAndKelompok(k.nama_kelompok).tugas)
        .filter(Boolean)
    )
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
    const klp = kelompokList.find(
      (k) => String(k.id_kelompok) === String(idKelompok)
    );
    const info = parseTugasAndKelompok(klp?.nama_kelompok || "");
    const riwayat = nilaiKelompokList.filter(
      (n) => String(n.id_kelompok) === String(idKelompok)
    );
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
        .filter(
          (k) =>
            parseTugasAndKelompok(k.nama_kelompok).tugas ===
            selectedTugasMenuSiswa
        )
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
      return (
        parseTugasAndKelompok(k.nama_kelompok).tugas === selectedTugasKelompok
      );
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
    .sort(
      (a, b) =>
        b.total_nilai - a.total_nilai ||
        a.nama_kelompok.localeCompare(b.nama_kelompok)
    );

  const kelasNameMap = Object.fromEntries(
    daftarKelas.map((k) => [String(k.id_kelas), k.nama_kelas])
  );
  const nilaiMap = nilaiList.reduce((acc, item) => {
    const key = `${item.id_kelas}-${item.id_siswa}`;
    if (!acc[key]) acc[key] = { total_nilai: 0, jumlah_tugas: 0 };
    acc[key].total_nilai += safeNum(item.nilai);
    acc[key].jumlah_tugas += 1;
    return acc;
  }, {});

  const leaderboard = allSiswa
    .map((s) => {
      const stat = nilaiMap[`${s.id_kelas}-${s.id_siswa}`] || {
        total_nilai: 0,
        jumlah_tugas: 0,
      };
      return {
        id_siswa: s.id_siswa,
        nama_siswa: s.nama_siswa,
        id_kelas: String(s.id_kelas),
        nama_kelas: kelasNameMap[String(s.id_kelas)] || String(s.id_kelas),
        total_nilai: stat.total_nilai,
        jumlah_tugas: stat.jumlah_tugas,
      };
    })
    .sort(
      (a, b) =>
        b.total_nilai - a.total_nilai || a.nama_siswa.localeCompare(b.nama_siswa)
    );

  const menuMeta = {
    home: { title: "Portal Siswa", sub: "Absensi QR • Rank • Kelompok" },
    absen: { title: "Absensi QR", sub: "Scan QR guru & verifikasi selfie" },
    leaderboard: { title: "Leaderboard", sub: "Peringkat total nilai siswa" },
    kelompok: {
      title: "Daftar Kelompok",
      sub: "Pembagian tim & anggota tugas",
    },
    nilai_kelompok: {
      title: "Nilai Kelompok",
      sub: "Peringkat kelompok per tugas",
    },
    riwayat: { title: "Riwayat Saya", sub: "Rekap kehadiran & nilai terbaru" },
  }[menu];

  const navItems = [
    { key: "home", label: "Home", icon: Home },
    { key: "kelompok", label: "Tim", icon: Users },
    { key: "absen", label: "Absen", icon: QrCode, primary: true },
    { key: "leaderboard", label: "Rank", icon: Trophy },
    { key: "riwayat", label: "Riwayat", icon: History },
  ];

  return (
    <div
      className={`min-h-[100dvh] bg-gradient-to-br from-slate-100 via-indigo-50/50 to-sky-50/70 text-slate-800 relative overflow-x-hidden flex flex-col items-center justify-start sm:justify-center sm:p-4 select-none transition ${
        isBlurred ? "blur-md brightness-75" : ""
      }`}
    >
      {/* Watermark tipis anti-screenshot */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.035] flex items-center justify-center rotate-[-24deg] z-0">
        <span className="text-4xl font-black tracking-widest uppercase text-slate-900">
          {lastSiswa?.nama_siswa || "PORTAL ABSENSI"} •{" "}
          {lastSiswa?.nama_kelas || "DO NOT SCREENSHOT"}
        </span>
      </div>

      {/* Main App Card */}
      <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-xl sm:rounded-[32px] sm:shadow-[0_28px_80px_rgba(15,23,42,0.12)] sm:border border-white min-h-[100dvh] sm:min-h-[680px] flex flex-col">
        {/* Header Sticky */}
        <div className="sticky top-0 z-20 px-5 pt-5 pb-4 bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 text-white overflow-hidden sm:rounded-t-[32px] shadow-[0_10px_28px_rgba(79,70,229,0.28)]">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/15 blur-xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 w-28 h-28 rounded-full bg-blue-300/25 blur-xl pointer-events-none" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]">
                <Sparkles size={20} />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight leading-tight">
                  {menuMeta.title}
                </h1>
                <p className="text-[11px] text-indigo-100 mt-0.5">
                  {menuMeta.sub}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-200/40 text-emerald-50 text-[10px] font-bold flex items-center gap-1 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
              LIVE
            </span>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-5 flex-1 pb-32">
          {tabSwitching ? (
            <TabTransitionSkeleton menu={menu} />
          ) : (
            <>
              {/* HOME */}
              {menu === "home" && (
                <div className="space-y-4">
                  {lastSiswa ? (
                    <div className="p-4 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white shadow-[0_18px_36px_rgba(15,23,42,0.28)] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center font-extrabold text-sm shrink-0 shadow-inner">
                            {getInitials(lastSiswa.nama_siswa)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-wider text-indigo-200 font-bold">
                              Halo kembali 👋
                            </p>
                            <h2 className="font-bold text-sm truncate">
                              {lastSiswa.nama_siswa}
                            </h2>
                            <p className="text-[11px] text-indigo-200">
                              {lastSiswa.nama_kelas}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => navigateTo("riwayat")}
                          className="text-right shrink-0 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl border border-white/15 transition active:scale-95"
                        >
                          <span className="text-[9px] uppercase text-indigo-200 font-bold block">
                            Total Poin
                          </span>
                          <span className="text-lg font-black text-amber-300 leading-none">
                            {riwayatData?.total_nilai ?? 0}
                          </span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKelas(String(lastSiswa.id_kelas));
                            setRankScope("kelas");
                            navigateTo("leaderboard");
                          }}
                          className="flex items-center justify-between bg-white/10 hover:bg-white/15 px-3 py-2 rounded-xl border border-white/10 transition text-left active:scale-95"
                        >
                          <div>
                            <span className="text-[9px] uppercase text-indigo-200 font-bold block">
                              Rank Kelas
                            </span>
                            <span className="text-sm font-black text-emerald-300 leading-tight">
                              {myRank.kelas ? `#${myRank.kelas}` : "-"}
                              <span className="text-[10px] font-semibold text-indigo-200/80 ml-1">
                                / {myRank.totalKelas || "-"}
                              </span>
                            </span>
                          </div>
                          <Trophy
                            size={15}
                            className="text-emerald-300 shrink-0"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setRankScope("semua");
                            navigateTo("leaderboard");
                          }}
                          className="flex items-center justify-between bg-white/10 hover:bg-white/15 px-3 py-2 rounded-xl border border-white/10 transition text-left active:scale-95"
                        >
                          <div>
                            <span className="text-[9px] uppercase text-indigo-200 font-bold block">
                              All Class
                            </span>
                            <span className="text-sm font-black text-amber-300 leading-tight">
                              {myRank.all ? `#${myRank.all}` : "-"}
                              <span className="text-[10px] font-semibold text-indigo-200/80 ml-1">
                                / {myRank.totalAll || "-"}
                              </span>
                            </span>
                          </div>
                          <Crown
                            size={15}
                            className="text-amber-300 shrink-0"
                          />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="px-4 py-3.5 rounded-2xl bg-indigo-50/90 border border-indigo-100 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Selamat datang! 👋
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Scan QR untuk mencatat kehadiran hari ini
                        </p>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => navigateTo("absen")}
                    className="group w-full p-5 rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-left flex items-center justify-between shadow-[0_14px_30px_rgba(79,70,229,0.35)] active:scale-[0.98] transition"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shadow-inner">
                        <QrCode size={25} className="text-white" />
                      </div>
                      <div>
                        <h2 className="font-bold text-base text-white">
                          Lakukan Absen
                        </h2>
                        <p className="text-xs text-indigo-100">
                          Scan QR guru & verifikasi selfie
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      size={20}
                      className="text-white/80 group-hover:translate-x-1 transition"
                    />
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => navigateTo("kelompok")}
                      className="p-4 rounded-2xl bg-white hover:bg-emerald-50/60 border border-slate-100 shadow-[0_8px_24px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_rgba(16,185,129,0.12)] text-left space-y-2.5 active:scale-[0.97] transition"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-sm">
                        <Users size={20} />
                      </div>
                      <div>
                        <h2 className="font-bold text-sm text-slate-800">
                          Daftar Tim
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          Pilih tugas & anggota
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => navigateTo("nilai_kelompok")}
                      className="p-4 rounded-2xl bg-white hover:bg-sky-50/60 border border-slate-100 shadow-[0_8px_24px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_rgba(14,165,233,0.12)] text-left space-y-2.5 active:scale-[0.97] transition"
                    >
                      <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shadow-sm">
                        <Award size={20} />
                      </div>
                      <div>
                        <h2 className="font-bold text-sm text-slate-800">
                          Nilai Tim
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          Podium per tugas
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => navigateTo("leaderboard")}
                      className="col-span-2 p-4 rounded-2xl bg-white hover:bg-amber-50/60 border border-slate-100 shadow-[0_8px_24px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_rgba(245,158,11,0.12)] flex items-center justify-between active:scale-[0.98] transition"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shadow-sm">
                          <Trophy size={20} />
                        </div>
                        <div className="text-left">
                          <h2 className="font-bold text-sm text-slate-800">
                            Leaderboard Individu
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            Total nilai tugas + nilai kelompok
                          </p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-400" />
                    </button>
                  </div>
                </div>
              )}

              {/* KELAS DROPDOWN */}
              {(menu === "leaderboard" ||
                menu === "kelompok" ||
                menu === "nilai_kelompok") && (
                <div className="mb-4">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Kelas Aktif
                  </label>
                  <select
                    value={selectedKelas}
                    onChange={(e) => setSelectedKelas(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-sm text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {daftarKelas.map((k) => (
                      <option key={k.id_kelas} value={k.id_kelas}>
                        {k.nama_kelas} ({k.tahun_ajaran})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* RIWAYAT SAYA */}
              {menu === "riwayat" && (
                <div className="space-y-4">
                  {!lastSiswa ? (
                    <div className="py-12 px-6 text-center rounded-3xl bg-slate-50 border border-dashed border-slate-200 shadow-inner space-y-3">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm">
                        <History size={28} />
                      </div>
                      <h3 className="font-bold text-sm text-slate-800">
                        Belum Ada Riwayat
                      </h3>
                      <p className="text-xs text-slate-500">
                        Lakukan absensi minimal 1 kali di HP ini agar riwayat
                        kehadiran & nilai kamu otomatis tersimpan.
                      </p>
                      <button
                        onClick={() => navigateTo("absen")}
                        className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-[0_8px_20px_rgba(79,70,229,0.3)]"
                      >
                        Scan QR Sekarang
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="p-4 rounded-3xl bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 shadow-[0_10px_28px_rgba(79,70,229,0.08)] space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <h2 className="font-bold text-slate-800 text-sm">
                              {lastSiswa.nama_siswa}
                            </h2>
                            <p className="text-[11px] text-slate-500">
                              {lastSiswa.nama_kelas} • NIS: {lastSiswa.nis}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase text-indigo-600 font-bold block">
                              Total Poin
                            </span>
                            <span className="text-2xl font-black text-indigo-700">
                              {riwayatData?.total_nilai ?? 0}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-indigo-100">
                          <div className="bg-white px-3 py-2 rounded-xl border border-indigo-100/80 shadow-sm flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-500 uppercase">
                              Rank Kelas
                            </span>
                            <span className="text-xs font-black text-emerald-600">
                              {myRank.kelas
                                ? `#${myRank.kelas} / ${myRank.totalKelas}`
                                : "-"}
                            </span>
                          </div>
                          <div className="bg-white px-3 py-2 rounded-xl border border-indigo-100/80 shadow-sm flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-500 uppercase">
                              All Class
                            </span>
                            <span className="text-xs font-black text-amber-600">
                              {myRank.all
                                ? `#${myRank.all} / ${myRank.totalAll}`
                                : "-"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {loadingData ? (
                        <SkeletonList count={3} />
                      ) : riwayatData ? (
                        <>
                          <div className="grid grid-cols-4 gap-2 text-center">
                            {[
                              {
                                label: "Hadir",
                                val: riwayatData.summary?.HADIR || 0,
                                cls: "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm",
                              },
                              {
                                label: "Izin",
                                val: riwayatData.summary?.IZIN || 0,
                                cls: "bg-sky-50 text-sky-700 border-sky-200 shadow-sm",
                              },
                              {
                                label: "Sakit",
                                val: riwayatData.summary?.SAKIT || 0,
                                cls: "bg-amber-50 text-amber-700 border-amber-200 shadow-sm",
                              },
                              {
                                label: "Alfa",
                                val:
                                  (riwayatData.summary?.["TIDAK HADIR"] || 0) +
                                  (riwayatData.summary?.ALFA || 0),
                                cls: "bg-rose-50 text-rose-700 border-rose-200 shadow-sm",
                              },
                            ].map((b) => (
                              <div
                                key={b.label}
                                className={`p-2.5 rounded-2xl border ${b.cls}`}
                              >
                                <span className="text-lg font-black block leading-none">
                                  {b.val}
                                </span>
                                <span className="text-[10px] font-bold mt-1 block">
                                  {b.label}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div>
                            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                              Riwayat Nilai Terbaru
                            </h3>
                            <div className="space-y-2">
                              {(riwayatData.nilai || []).length > 0 ? (
                                riwayatData.nilai.map((n, i) => (
                                  <div
                                    key={i}
                                    className="px-4 py-3 rounded-2xl bg-white border border-slate-100 shadow-[0_4px_14px_rgba(15,23,42,0.04)] flex items-center justify-between text-xs"
                                  >
                                    <div className="min-w-0 pr-2">
                                      <p className="font-semibold text-slate-800 truncate">
                                        {n.keterangan || "Tugas"}
                                      </p>
                                      <p className="text-[10px] text-slate-400">
                                        {n.tanggal}
                                      </p>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-700 font-bold shrink-0 shadow-sm">
                                      +{safeNum(n.nilai)}
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <p className="text-xs text-slate-400 text-center py-6 bg-slate-50 rounded-2xl border border-dashed">
                                  Belum ada nilai masuk.
                                </p>
                              )}
                            </div>
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400 text-center py-6">
                          Riwayat belum tersedia.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* ABSEN */}
              {menu === "absen" && (
                <div className="space-y-4">
                  {step === "scan" && (
                    <div className="space-y-4">
                      <div className="relative rounded-3xl overflow-hidden bg-slate-900/5 border-2 border-dashed border-indigo-200 min-h-[270px] flex flex-col items-center justify-center p-4 shadow-inner">
                        {scanning ? (
                          <div
                            id="qr-reader"
                            className="w-full rounded-2xl overflow-hidden"
                          />
                        ) : (
                          <div className="relative w-48 h-48 flex flex-col items-center justify-center">
                            <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-indigo-600 rounded-tl-xl" />
                            <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-indigo-600 rounded-tr-xl" />
                            <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-indigo-600 rounded-bl-xl" />
                            <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-indigo-600 rounded-br-xl" />
                            <div className="w-16 h-16 rounded-2xl bg-indigo-100 flex items-center justify-center shadow-[0_8px_20px_rgba(79,70,229,0.2)]">
                              <QrCode size={34} className="text-indigo-600" />
                            </div>
                            <p className="text-[11px] font-medium text-slate-500 mt-3 text-center px-2">
                              Arahkan kamera belakang ke QR Code guru
                            </p>
                          </div>
                        )}
                      </div>
                      {scanError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs">
                          {scanError}
                        </div>
                      )}
                      {!scanning ? (
                        <button
                          onClick={startScanner}
                          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_12px_26px_rgba(79,70,229,0.32)] active:scale-[0.98] transition"
                        >
                          <Camera size={18} /> Buka Kamera & Scan QR
                        </button>
                      ) : (
                        <button
                          onClick={stopScanner}
                          className="w-full py-3 rounded-2xl bg-slate-200 text-slate-700 font-semibold text-sm"
                        >
                          Tutup Kamera
                        </button>
                      )}
                      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                        <ShieldCheck size={14} /> 1 perangkat hanya dapat absen
                        1x per sesi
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
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500"
                        >
                          <ArrowLeft size={14} /> Scan ulang
                        </button>
                        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold shadow-sm">
                          {qrData?.nama_kelas || qrData?.id_kelas}
                        </span>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                          <UserCheck size={14} className="text-indigo-600" />{" "}
                          Pilih Nama Kamu
                        </label>
                        <select
                          value={selectedSiswaId}
                          onChange={(e) => setSelectedSiswaId(e.target.value)}
                          required
                          className="w-full px-3.5 py-3 rounded-2xl bg-white border border-slate-200 shadow-sm text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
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
                          <Camera size={14} className="text-indigo-600" /> Foto
                          Selfie Verifikasi
                        </label>
                        <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-inner">
                          {fotoBase64 ? (
                            <img
                              src={fotoBase64}
                              alt="Selfie"
                              className="w-full object-cover"
                            />
                          ) : cameraActive ? (
                            <video
                              ref={videoRef}
                              autoPlay
                              playsInline
                              muted
                              className="w-full object-cover scale-x-[-1]"
                            />
                          ) : (
                            <div className="py-12 text-center text-xs text-slate-400">
                              Kamera depan belum aktif
                            </div>
                          )}
                        </div>
                        <canvas ref={canvasRef} className="hidden" />
                        <div className="mt-2.5 flex gap-2">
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
                              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-md"
                            >
                              📸 Jepret Selfie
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
                      </div>
                      <button
                        type="submit"
                        disabled={submitting || !selectedSiswaId || !fotoBase64}
                        className="w-full py-3.5 rounded-2xl bg-indigo-600 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_12px_26px_rgba(79,70,229,0.3)]"
                      >
                        <Send size={16} />{" "}
                        {submitting
                          ? "Mengunggah foto & absen..."
                          : "Kirim Absensi Sekarang"}
                      </button>
                    </form>
                  )}

                  {step === "success" && (
                    <div className="text-center py-6 space-y-4">
                      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50 shadow-lg">
                        <CheckCircle2 size={42} />
                      </div>
                      <div>
                        <h2 className="text-xl font-extrabold text-slate-800">
                          Absensi Berhasil!
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Kehadiran & bukti selfie sudah terkirim.
                        </p>
                      </div>
                      <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-md text-left text-xs space-y-2.5">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Nama</span>
                          <span className="font-bold text-slate-800">
                            {successInfo?.nama_siswa}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Kelas</span>
                          <span className="font-semibold text-indigo-600">
                            {successInfo?.nama_kelas}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Waktu</span>
                          <span className="font-mono font-semibold text-emerald-600">
                            {successInfo?.tanggal} • {successInfo?.jam}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => navigateTo("riwayat")}
                        className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(16,185,129,0.3)]"
                      >
                        <History size={15} /> Lihat Riwayat & Nilai Saya
                      </button>
                      <button
                        onClick={() => navigateTo("home")}
                        className="w-full py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold"
                      >
                        Kembali ke Home
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* LEADERBOARD */}
              {menu === "leaderboard" && (
                <div className="space-y-4">
                  <div className="flex rounded-2xl bg-slate-100/90 p-1 text-xs font-bold shadow-inner">
                    <button
                      onClick={() => setRankScope("kelas")}
                      className={`flex-1 py-2 rounded-xl transition-all duration-200 ${
                        rankScope === "kelas"
                          ? "bg-white text-indigo-600 shadow-[0_4px_12px_rgba(15,23,42,0.08)]"
                          : "text-slate-500"
                      }`}
                    >
                      Per Kelas
                    </button>
                    <button
                      onClick={() => setRankScope("semua")}
                      className={`flex-1 py-2 rounded-xl transition-all duration-200 ${
                        rankScope === "semua"
                          ? "bg-white text-indigo-600 shadow-[0_4px_12px_rgba(15,23,42,0.08)]"
                          : "text-slate-500"
                      }`}
                    >
                      Semua Kelas
                    </button>
                  </div>
                  {loadingData ? (
                    <SkeletonList count={5} />
                  ) : leaderboard.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-10 bg-slate-50 rounded-2xl border border-dashed">
                      Belum ada data nilai untuk ditampilkan.
                    </p>
                  ) : (
                    <>
                      <PodiumTop3
                        items={leaderboard.slice(0, 3)}
                        type="siswa"
                      />
                      <div className="space-y-2.5">
                        {leaderboard.slice(3).map((row, idx) => (
                          <div
                            key={`${row.id_kelas}-${row.id_siswa}`}
                            className="px-4 py-3 rounded-2xl border bg-white border-slate-100 shadow-[0_6px_18px_rgba(15,23,42,0.04)] flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-black w-7 text-center text-slate-400 shrink-0">
                                #{idx + 4}
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 text-sm truncate">
                                  {row.nama_siswa}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {rankScope === "semua"
                                    ? `${row.nama_kelas} • `
                                    : ""}
                                  {row.jumlah_tugas} penilaian
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-700 font-bold text-sm shadow-sm">
                              {row.total_nilai}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* KELOMPOK */}
              {menu === "kelompok" && (
                <div className="space-y-3">
                  {loadingData ? (
                    <SkeletonList count={4} />
                  ) : !selectedTugasMenuSiswa ? (
                    daftarTugasMenuSiswa.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-10 bg-slate-50 rounded-2xl border border-dashed">
                        Belum ada kelompok tugas di kelas ini.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {daftarTugasMenuSiswa.map((t) => (
                          <button
                            key={t.nama_tugas}
                            type="button"
                            onClick={() =>
                              setSelectedTugasMenuSiswa(t.nama_tugas)
                            }
                            className="w-full text-left p-4 rounded-2xl bg-white hover:bg-emerald-50/60 border border-slate-100 shadow-[0_6px_20px_rgba(15,23,42,0.05)] flex items-center justify-between gap-3 active:scale-[0.98] transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 shadow-sm">
                                <FolderOpen size={18} />
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-bold text-sm text-slate-800 truncate">
                                  {t.nama_tugas}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                  {t.jumlah_kelompok} kelompok
                                </p>
                              </div>
                            </div>
                            <ChevronRight
                              size={18}
                              className="text-slate-400"
                            />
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
                        <span className="text-xs font-bold text-emerald-700 truncate">
                          {selectedTugasMenuSiswa}
                        </span>
                      </div>
                      <div className="relative">
                        <Search
                          size={14}
                          className="absolute left-3.5 top-3 text-slate-400"
                        />
                        <input
                          type="text"
                          placeholder="Cari nama kamu atau kelompok..."
                          value={searchKelompok}
                          onChange={(e) =>
                            setSearchKelompok(sanitizeSearch(e.target.value))
                          }
                          className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div className="space-y-2.5">
                        {kelompokDalamTugasSiswa.map((k) => {
                          const detail = getKelompokDetailById(k.id_kelompok);
                          return (
                            <button
                              key={k.id_kelompok}
                              type="button"
                              onClick={() => setActiveKelompokModal(detail)}
                              className="w-full text-left p-4 rounded-2xl bg-white border border-slate-100 shadow-[0_6px_18px_rgba(15,23,42,0.05)] flex items-center justify-between gap-3 active:scale-[0.98] transition"
                            >
                              <div className="space-y-1 min-w-0">
                                <h3 className="font-bold text-sm text-slate-800">
                                  {detail.nama_kelompok}
                                </h3>
                                <p className="text-[11px] text-slate-500 line-clamp-1">
                                  {detail.anggota.map((a) => a.nama).join(", ")}
                                </p>
                              </div>
                              <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-600 font-bold text-xs shrink-0 shadow-sm">
                                {detail.total_nilai} pts
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* NILAI KELOMPOK */}
              {menu === "nilai_kelompok" && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-sky-50/90 border border-sky-100 shadow-sm">
                    <label className="text-[10px] font-bold text-sky-700 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                      <ClipboardList size={13} /> Pilih Tugas
                    </label>
                    <select
                      value={selectedTugasKelompok}
                      onChange={(e) => setSelectedTugasKelompok(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm font-semibold outline-none focus:ring-2 focus:ring-sky-400"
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
                    <SkeletonList count={4} />
                  ) : leaderboardKelompok.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-10 bg-slate-50 rounded-2xl border border-dashed">
                      Belum ada nilai kelompok.
                    </p>
                  ) : (
                    <>
                      <PodiumTop3
                        items={leaderboardKelompok.slice(0, 3)}
                        type="kelompok"
                        onSelect={(item) =>
                          setActiveKelompokModal(
                            getKelompokDetailById(item.id_kelompok)
                          )
                        }
                      />
                      <div className="space-y-2.5">
                        {leaderboardKelompok.slice(3).map((row, idx) => (
                          <button
                            key={row.id_kelompok}
                            type="button"
                            onClick={() =>
                              setActiveKelompokModal(
                                getKelompokDetailById(row.id_kelompok)
                              )
                            }
                            className="w-full text-left px-4 py-3.5 rounded-2xl border bg-white border-slate-100 shadow-[0_6px_18px_rgba(15,23,42,0.04)] flex items-center justify-between active:scale-[0.98] transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-black w-7 text-center text-slate-400">
                                #{idx + 4}
                              </span>
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase text-indigo-600 block truncate">
                                  {row.nama_tugas}
                                </span>
                                <p className="font-bold text-slate-800 text-sm truncate">
                                  {row.nama_kelompok}
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-xl bg-sky-100 text-sky-700 font-bold text-sm shadow-sm">
                              {row.total_nilai}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Floating Glass Pill Navbar — DI LUAR Main App Card */}
      <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[424px] z-40 bg-white/90 backdrop-blur-xl border border-white/80 rounded-[28px] px-2 py-2 flex items-center justify-around shadow-[0_14px_40px_rgba(15,23,42,0.16),0_2px_8px_rgba(79,70,229,0.08)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            menu === item.key ||
            (item.key === "kelompok" && menu === "nilai_kelompok");
          if (item.primary) {
            return (
              <button
                key={item.key}
                onClick={() => navigateTo(item.key)}
                className="flex flex-col items-center -mt-7 active:scale-90 transition-transform duration-200"
              >
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 text-white flex items-center justify-center border-4 border-white transition-all duration-300 ${
                    active
                      ? "shadow-[0_10px_28px_rgba(79,70,229,0.55)] scale-105 ring-4 ring-indigo-500/20"
                      : "shadow-[0_8px_22px_rgba(79,70,229,0.38)]"
                  }`}
                >
                  <Icon size={24} />
                </div>
                <span
                  className={`text-[10px] font-bold mt-1 transition-colors ${
                    active ? "text-indigo-600" : "text-slate-500"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          }
          return (
            <button
              key={item.key}
              onClick={() => navigateTo(item.key)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all duration-300 active:scale-95 ${
                active
                  ? "text-indigo-600 bg-indigo-50/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_4px_12px_rgba(79,70,229,0.12)]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50/80"
              }`}
            >
              <Icon
                size={20}
                strokeWidth={active ? 2.6 : 2}
                className={`transition-transform duration-300 ${
                  active ? "-translate-y-0.5" : ""
                }`}
              />
              <span className="text-[10px] font-bold">{item.label}</span>
              {active && (
                <span className="w-1 h-1 rounded-full bg-indigo-600 mt-0.5 shadow-[0_0_6px_rgba(79,70,229,0.7)]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Modal Detail Kelompok */}
      {activeKelompokModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveKelompokModal(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between shadow-md">
              <div>
                <h2 className="text-lg font-bold">
                  {activeKelompokModal.nama_kelompok}
                </h2>
                <p className="text-xs text-indigo-100">
                  {activeKelompokModal.nama_tugas}
                </p>
              </div>
              <button
                onClick={() => setActiveKelompokModal(null)}
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-5 overflow-y-auto">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 shadow-sm flex items-center justify-between">
                <span className="text-xs uppercase text-indigo-600 font-bold">
                  Total Nilai
                </span>
                <span className="text-3xl font-extrabold text-indigo-700">
                  {activeKelompokModal.total_nilai}
                </span>
              </div>
              <div className="space-y-2">
                {activeKelompokModal.anggota.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 shadow-sm"
                  >
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(a.nama)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {a.nama}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        NIS: {a.nis}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                {activeKelompokModal.riwayat.map((r, i) => (
                  <div
                    key={i}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 shadow-sm flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                        <FileText size={12} className="text-slate-400" />
                        {r.keterangan || activeKelompokModal.nama_tugas}
                      </p>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Calendar size={11} /> {r.tanggal || "-"}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-700 font-bold text-sm shadow-sm">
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