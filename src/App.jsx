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
  ChevronDown,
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
  TrendingDown,
  Lock,
  Sparkles,
  Settings,
  Smartphone,
  Clock,
  Check,
  Ban,
} from "lucide-react";

const SCRIPT_URL = (import.meta.env.VITE_SCRIPT_URL || "").trim();
const CLASS_RELEGATION_COUNT = 3;
const ALL_CLASS_RELEGATION_COUNT = 10;
const DEVICE_ID_KEY = "portal_device_id";
const RESET_REQ_KEY = "portal_reset_request";
const RESET_TTL_MS = 5 * 60 * 1000;

function formatCountdown(ms) {
  const safe = Math.max(0, Number(ms) || 0);
  const totalSec = Math.floor(safe / 1000);
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

function getDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? `dev-${crypto.randomUUID()}`
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return "dev-fallback";
  }
}

function getDeviceLabel() {
  if (typeof navigator === "undefined") return "Perangkat Web";
  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "Web";
  let browser = "Browser";
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/Chrome\//.test(ua)) browser = "Chrome";
  else if (/Firefox\//.test(ua)) browser = "Firefox";
  else if (/Safari\//.test(ua)) browser = "Safari";

  let os = platform;
  if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return `${browser} • ${os}`;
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

function getRelegationZoneSize(total, scope = "kelas") {
  const target = scope === "semua" ? ALL_CLASS_RELEGATION_COUNT : CLASS_RELEGATION_COUNT;
  if (!total || total <= target) return 0;
  return target;
}

function getRelegationCutoff(total, scope = "kelas") {
  const zoneSize = getRelegationZoneSize(total, scope);
  if (!zoneSize) return Infinity;
  return total - zoneSize;
}

function getRankZone(rank, total, scope = "kelas") {
  if (!rank || !total) return "normal";
  if (rank === 1) return "top";
  if (rank > getRelegationCutoff(total, scope)) return "relegation";
  return "normal";
}

function clearLocalLocksAndProfile() {
  try {
    localStorage.removeItem("siswa_last_profile");
    localStorage.removeItem(RESET_REQ_KEY);
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith("absen_lock_")) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

function AnimatedSegmentedSwitch({ value, onChange, options }) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const count = Math.max(1, options.length);

  return (
    <div
      role="tablist"
      className="relative grid w-full max-w-sm rounded-2xl bg-[#1F1512]/90 p-1.5 text-xs font-extrabold shadow-inner border border-[#3E2723]/40 overflow-hidden"
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute top-1.5 bottom-1.5 left-1.5 rounded-xl bg-gradient-to-r from-[#E8C9A6] via-[#F3DEC4] to-[#E2BA8B] shadow-[0_4px_14px_rgba(232,201,166,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          width: `calc((100% - 12px) / ${count})`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />
      {options.map((opt) => {
        const isActive = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors duration-200 active:scale-[0.97] ${
              isActive ? "text-[#1F1512]" : "text-[#E8C9A6]/75 hover:text-white"
            }`}
          >
            {Icon && (
              <Icon
                size={14}
                className={`transition-transform duration-300 ${isActive ? "scale-110" : "opacity-80"}`}
              />
            )}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function SearchableStudentDropdown({
  students = [],
  value,
  onChange,
  lockedProfile = null,
  placeholder = "Cari atau pilih nama kamu...",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s.id_siswa) === String(value)) || null,
    [students, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        String(s.nama_siswa || "").toLowerCase().includes(q) ||
        String(s.nis || "").toLowerCase().includes(q)
    );
  }, [students, query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-4 py-3.5 rounded-2xl bg-white border text-left flex items-center justify-between gap-3 transition shadow-sm ${
          open
            ? "border-[#8C6239] ring-4 ring-[#E8C9A6]/45"
            : "border-[#C8A27A]/70 hover:border-[#8C6239]"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#F5ECE1] text-[#3E2723] font-extrabold text-xs flex items-center justify-center shrink-0">
            {selectedStudent ? getInitials(selectedStudent.nama_siswa) : <UserCheck size={17} />}
          </div>
          <div className="min-w-0">
            {selectedStudent ? (
              <>
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {selectedStudent.nama_siswa}
                </p>
                <p className="text-[11px] text-slate-500 font-mono truncate">
                  NIS: {selectedStudent.nis}
                  {lockedProfile && String(lockedProfile.id_siswa) === String(selectedStudent.id_siswa)
                    ? " • Auto dari browser"
                    : ""}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold text-slate-600 truncate">{placeholder}</p>
                <p className="text-[10px] text-slate-400">Ketik nama atau NIS untuk memfilter</p>
              </>
            )}
          </div>
        </div>
        <ChevronDown
          size={18}
          className={`text-[#8C6239] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-2 z-30 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-fade-up">
          <div className="p-2.5 bg-[#FAF7F2] border-b border-slate-100 relative">
            <Search size={14} className="absolute left-5 top-5 text-[#8C6239]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(sanitizeSearch(e.target.value))}
              placeholder="Cari nama atau NIS..."
              className="w-full pl-8 pr-8 py-2 rounded-xl bg-white border border-[#E6D5C3] text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[#C8A27A]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-4 top-4.5 text-slate-400 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-400">
                Nama/NIS tidak ditemukan.
              </div>
            ) : (
              filtered.map((s) => {
                const isSelected = String(s.id_siswa) === String(value);
                const isSaved =
                  lockedProfile && String(lockedProfile.id_siswa) === String(s.id_siswa);
                return (
                  <button
                    key={s.id_siswa}
                    type="button"
                    onClick={() => {
                      onChange(String(s.id_siswa));
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`w-full px-4 py-3 text-left flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? "bg-[#F5ECE1] text-[#1F1512]"
                        : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate">{s.nama_siswa}</p>
                      <p className="text-[10px] text-slate-500 font-mono">NIS: {s.nis}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSaved && (
                        <span className="px-2 py-0.5 rounded-full bg-[#1F1512] text-[#E8C9A6] text-[9px] font-bold">
                          Tersimpan
                        </span>
                      )}
                      {isSelected && <CheckCircle2 size={16} className="text-[#8C6239]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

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

function PodiumTop3({ items = [], type = "siswa", onSelect, topAllId = null }) {
  if (!items || items.length === 0) return null;
  const top1 = items[0];
  const top2 = items[1];
  const top3 = items[2];

  const renderSlot = (item, rank) => {
    if (!item) return <div className="flex-1" />;
    const isFirst = rank === 1;
    const label = type === "siswa" ? item.nama_siswa : item.nama_kelompok;
    const sub = type === "siswa" ? `${item.jumlah_tugas} tugas` : item.nama_tugas;
    const itemId = type === "siswa" ? `${item.id_kelas}-${item.id_siswa}` : item.id_kelompok;
    const isTopAll = isFirst && topAllId && itemId === topAllId;

    const styles = {
      1: {
        avatar: isTopAll
          ? "bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 text-[#1F1512] ring-4 ring-amber-200 w-15 h-15 text-sm 2xl:w-20 2xl:h-20 2xl:text-lg shadow-lg animate-top-all-aura"
          : "bg-[#1F1512] text-[#E8C9A6] ring-4 ring-[#F5ECE1] w-14 h-14 text-sm 2xl:w-20 2xl:h-20 2xl:text-lg shadow-md animate-top-class-pulse",
        bar: isTopAll
          ? "bg-gradient-to-t from-amber-700 via-amber-500 to-yellow-300 text-[#1F1512] h-24 2xl:h-32"
          : "bg-gradient-to-t from-[#1F1512] to-[#3E2723] text-white h-22 2xl:h-30",
        badge: isTopAll ? "bg-amber-200 text-amber-950" : "bg-amber-100 text-amber-800",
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
        {isFirst && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black mb-1 ${
              isTopAll
                ? "bg-amber-300 text-[#1F1512] animate-bounce"
                : "bg-[#1F1512] text-[#E8C9A6]"
            }`}
          >
            <Crown size={11} className="fill-current" />
            {isTopAll ? "TOP ALL" : "TOP CLASS"}
          </span>
        )}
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

export default function App() {
  const [menu, setMenu] = useState("home");
  const [tabSwitching, setTabSwitching] = useState(false);
  const [isBlurred, setIsBlurred] = useState(false);
  const [isIOS] = useState(() => isIOSDevice());
  const tabTimerRef = useRef(null);

  const [deviceId] = useState(() => getDeviceId());
  const [deviceLabel] = useState(() => getDeviceLabel());

  const [lastSiswa, setLastSiswa] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("siswa_last_profile") || "null");
    } catch {
      return null;
    }
  });

  const [resetRequest, setResetRequest] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RESET_REQ_KEY) || "null");
    } catch {
      return null;
    }
  });
  const [resetRemainingMs, setResetRemainingMs] = useState(0);
  const [sendingResetReq, setSendingResetReq] = useState(false);

  const [daftarKelas, setDaftarKelas] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("siswa_last_profile") || "null");
      return saved?.id_kelas ? String(saved.id_kelas) : "";
    } catch {
      return "";
    }
  });
  const [loadingData, setLoadingData] = useState(false);
  const [fetchError, setFetchError] = useState("");

  const [siswaKelas, setSiswaKelas] = useState([]);
  const [allSiswa, setAllSiswa] = useState([]);
  const [nilaiList, setNilaiList] = useState([]);
  const [allNilaiList, setAllNilaiList] = useState([]);
  const [rankScope, setRankScope] = useState("kelas");
  const [kelompokList, setKelompokList] = useState([]);
  const [nilaiKelompokList, setNilaiKelompokList] = useState([]);

  const [selectedTugasKelompok, setSelectedTugasKelompok] = useState("ALL");
  const [selectedTugasMenuSiswa, setSelectedTugasMenuSiswa] = useState(null);
  const [searchKelompok, setSearchKelompok] = useState("");
  const [searchRank, setSearchRank] = useState("");
  const [activeKelompokModal, setActiveKelompokModal] = useState(null);

  const [riwayatData, setRiwayatData] = useState({
    total_nilai: 0,
    summary: { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0 },
    nilai: [],
  });
  const [myRank, setMyRank] = useState({
    kelas: null,
    totalKelas: 0,
    topClassName: null,
    all: null,
    totalAll: 0,
    topAllName: null,
  });

  const [step, setStep] = useState("scan");
  const [qrData, setQrData] = useState(null);
  const [activeUnlockKey, setActiveUnlockKey] = useState("default");
  const [daftarSiswaAbsen, setDaftarSiswaAbsen] = useState([]);
  const [selectedSiswaId, setSelectedSiswaId] = useState("");
  const [deviceLockedForSession, setDeviceLockedForSession] = useState(false);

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

  const lockedKelasId = lastSiswa?.id_kelas ? String(lastSiswa.id_kelas) : "";
  const isKelasLocked = Boolean(lockedKelasId);

  const activeKelasObj = useMemo(
    () => daftarKelas.find((k) => String(k.id_kelas) === String(selectedKelas)),
    [daftarKelas, selectedKelas]
  );

  const activeKelasLabel = useMemo(() => {
    if (activeKelasObj) {
      return `${activeKelasObj.nama_kelas} (${activeKelasObj.tahun_ajaran})`;
    }
    if (lastSiswa?.nama_kelas) {
      return lastSiswa.nama_kelas;
    }
    return selectedKelas || "Kelas Saya";
  }, [activeKelasObj, lastSiswa, selectedKelas]);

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

  // Guard otomatis: jika belum terikat profil, jangan biarkan berada di menu pengaturan
  useEffect(() => {
    if (!lastSiswa && menu === "settings") {
      setMenu("home");
    }
  }, [lastSiswa, menu]);

  useEffect(() => {
    if (lockedKelasId && selectedKelas !== lockedKelasId) {
      setSelectedKelas(lockedKelasId);
    }
  }, [lockedKelasId, selectedKelas]);

  useEffect(() => {
    if (lastSiswa?.id_siswa || lastSiswa?.nama_siswa) {
      loadRiwayatSaya(lastSiswa);
      loadMyRank(lastSiswa);
    }
  }, []);

  useEffect(() => {
    if (selectedKelas && lastSiswa?.id_siswa) {
      loadKelompokData(true);
    }
  }, [selectedKelas, lastSiswa?.id_siswa]);

  // Polling status request reset ke backend (get_reset_requests)
  useEffect(() => {
    if (!resetRequest?.request_id || resetRequest.status !== "PENDING" || !SCRIPT_URL) {
      setResetRemainingMs(0);
      return undefined;
    }
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await safeFetch(
          `${SCRIPT_URL}?action=get_reset_requests&request_id=${encodeURIComponent(
            resetRequest.request_id
          )}&device_id=${encodeURIComponent(deviceId)}&include_expired=1&_t=${Date.now()}`
        );
        const raw = await res.json();
        if (cancelled || !raw) return;

        const list = Array.isArray(raw) ? raw : raw?.data || raw?.requests || [];
        const data = list[0] || raw;
        if (!data || typeof data !== "object") return;

        const status = String(data.status || "PENDING").toUpperCase();
        const reqMs = Date.parse(data.requested_at || resetRequest.requested_at || 0) || Date.now();
        const expMs = Date.parse(data.expires_at || 0) || reqMs + RESET_TTL_MS;
        const rem =
          typeof data.remaining_ms === "number"
            ? Math.max(0, data.remaining_ms)
            : Math.max(0, expMs - Date.now());

        if (status === "APPROVED") {
          clearLocalLocksAndProfile();
          setLastSiswa(null);
          setResetRequest(null);
          setResetRemainingMs(0);
          setSelectedKelas(daftarKelas[0]?.id_kelas ? String(daftarKelas[0].id_kelas) : "");
          setRiwayatData({ total_nilai: 0, summary: { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0 }, nilai: [] });
          setMyRank({ kelas: null, totalKelas: 0, topClassName: null, all: null, totalAll: 0, topAllName: null });
          Swal.fire({
            icon: "success",
            title: "Reset Disetujui Guru",
            text: "Kunci perangkat & kelas sudah otomatis di-reset. Silakan scan QR kelas baru.",
          });
        } else if (status === "REJECTED") {
          const updated = {
            ...resetRequest,
            status: "REJECTED",
            note: data.note || "",
            expires_at_ms: expMs,
          };
          localStorage.setItem(RESET_REQ_KEY, JSON.stringify(updated));
          setResetRequest(updated);
          setResetRemainingMs(0);
          Swal.fire({
            icon: "info",
            title: "Permintaan Ditolak Guru",
            text: data.note || "Guru menolak permintaan reset perangkat ini. Kamu bisa ajukan ulang.",
          });
        } else if (status === "EXPIRED" || rem <= 0) {
          const updated = {
            ...resetRequest,
            status: "EXPIRED",
            note: data.note || "Kadaluarsa (5 menit)",
            expires_at_ms: expMs,
          };
          localStorage.setItem(RESET_REQ_KEY, JSON.stringify(updated));
          setResetRequest(updated);
          setResetRemainingMs(0);
        } else {
          const updated = {
            ...resetRequest,
            status: "PENDING",
            requested_at: data.requested_at || resetRequest.requested_at,
            expires_at_ms: expMs,
          };
          localStorage.setItem(RESET_REQ_KEY, JSON.stringify(updated));
          setResetRequest(updated);
          setResetRemainingMs(rem);
        }
      } catch {}
    };

    poll();
    const timer = setInterval(poll, 6000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [resetRequest?.request_id, resetRequest?.status, deviceId, daftarKelas]);

  // Countdown 5 menit lokal selama status PENDING
  useEffect(() => {
    if (!resetRequest?.request_id || resetRequest.status !== "PENDING") {
      setResetRemainingMs(0);
      return undefined;
    }
    const expMs =
      Number(resetRequest.expires_at_ms || 0) ||
      (Date.parse(resetRequest.requested_at || 0) || Date.now()) + RESET_TTL_MS;

    const tick = () => {
      const left = Math.max(0, expMs - Date.now());
      setResetRemainingMs(left);
      if (left <= 0) {
        const updated = {
          ...resetRequest,
          status: "EXPIRED",
          note: resetRequest.note || "Kadaluarsa (5 menit)",
        };
        localStorage.setItem(RESET_REQ_KEY, JSON.stringify(updated));
        setResetRequest(updated);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [resetRequest?.request_id, resetRequest?.status, resetRequest?.expires_at_ms, resetRequest?.requested_at]);

  useEffect(() => {
    if (!selectedKelas) return;
    if (menu === "leaderboard") loadLeaderboard();
    if (menu === "kelompok" || menu === "nilai_kelompok") {
      setSelectedTugasKelompok("ALL");
      setSelectedTugasMenuSiswa(null);
      setSearchKelompok("");
      loadKelompokData(false);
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

      const savedKelas = lastSiswa?.id_kelas ? String(lastSiswa.id_kelas) : "";
      if (savedKelas) {
        setSelectedKelas(savedKelas);
      } else if (list.length > 0 && !selectedKelas) {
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
      setAllNilaiList(nList);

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
        topClassName: rankedKelas[0]?.nama_siswa || null,
        all: idxAll !== -1 ? idxAll + 1 : null,
        totalAll: rankedAll.length,
        topAllName: rankedAll[0]?.nama_siswa || null,
      });
    } catch {}
  }

  async function loadLeaderboard() {
    const effectiveKelas = lockedKelasId || selectedKelas;
    if (!SCRIPT_URL || !effectiveKelas) return;
    setLoadingData(true);
    setFetchError("");
    try {
      const ts = Date.now();
      const target = rankScope === "semua" ? "ALL" : effectiveKelas;
      const siswaUrl =
        rankScope === "semua"
          ? `${SCRIPT_URL}?action=get_siswa&_t=${ts}`
          : `${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(effectiveKelas)}&_t=${ts}`;
      const [resNilai, resSiswa, resAllNilai] = await Promise.all([
        safeFetch(`${SCRIPT_URL}?action=get_nilai&id_kelas=${encodeURIComponent(target)}&_t=${ts}`),
        safeFetch(siswaUrl),
        safeFetch(`${SCRIPT_URL}?action=get_nilai&id_kelas=ALL&_t=${ts}`),
      ]);
      const [dNilai, dSiswa, dAllNilai] = await Promise.all([
        resNilai.json(),
        resSiswa.json(),
        resAllNilai.json(),
      ]);
      setNilaiList(Array.isArray(dNilai) ? dNilai : []);
      setAllSiswa(Array.isArray(dSiswa) ? dSiswa : []);
      setAllNilaiList(Array.isArray(dAllNilai) ? dAllNilai : []);
    } catch (err) {
      setFetchError(`Gagal mengambil leaderboard: ${err?.message || "Error jaringan"}`);
      setNilaiList([]);
      setAllSiswa([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadKelompokData(silent = false) {
    const effectiveKelas = lockedKelasId || selectedKelas;
    if (!SCRIPT_URL || !effectiveKelas) return;
    if (!silent) {
      setLoadingData(true);
      setFetchError("");
    }
    try {
      const ts = Date.now();
      const [resSiswa, resKlp, resNilaiKlp] = await Promise.all([
        safeFetch(`${SCRIPT_URL}?action=get_siswa&id_kelas=${encodeURIComponent(effectiveKelas)}&_t=${ts}`),
        safeFetch(`${SCRIPT_URL}?action=get_kelompok&id_kelas=${encodeURIComponent(effectiveKelas)}&_t=${ts}`),
        safeFetch(`${SCRIPT_URL}?action=get_nilai_kelompok&id_kelas=${encodeURIComponent(effectiveKelas)}&_t=${ts}`),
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
      if (!silent) {
        setFetchError(`Gagal mengambil data kelompok: ${err?.message || "Error jaringan"}`);
        setSiswaKelas([]);
        setKelompokList([]);
        setNilaiKelompokList([]);
      }
    } finally {
      if (!silent) setLoadingData(false);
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

  async function handleRequestResetToTeacher(overrideKelasId = null) {
    if (!SCRIPT_URL || sendingResetReq) return;
    const confirm = await Swal.fire({
      icon: "question",
      title: "Kirim Request Reset ke Guru?",
      html: `
        <div class="text-left text-xs space-y-1.5">
          <p><b>Nama Siswa:</b> ${lastSiswa?.nama_siswa || "Belum terikat"}</p>
          <p><b>Kelas Aktif:</b> ${overrideKelasId || activeKelasLabel}</p>
          <p><b>Perangkat:</b> ${deviceLabel}</p>
          <p class="text-slate-500 pt-1">HP akan otomatis reset setelah guru menyetujui di dashboard.</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Kirim Request",
      cancelButtonText: "Batal",
      confirmButtonColor: "#1F1512",
    });
    if (!confirm.isConfirmed) return;

    setSendingResetReq(true);
    try {
      const nowMs = Date.now();
      const payload = {
        action: "request_reset_device",
        device_id: deviceId,
        device_label: deviceLabel,
        id_siswa: lastSiswa?.id_siswa || "",
        nama_siswa: lastSiswa?.nama_siswa || "Belum terikat",
        nis: lastSiswa?.nis || "-",
        id_kelas: overrideKelasId || lastSiswa?.id_kelas || selectedKelas || "",
        session_id: qrData?.session_id || "",
        requested_at: new Date(nowMs).toISOString(),
      };
      const res = await safeFetch(SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      const expMs = Date.parse(result?.expires_at || 0) || nowMs + RESET_TTL_MS;
      const reqObj = {
        request_id: result?.request_id || `req-${nowMs}`,
        status: "PENDING",
        requested_at: payload.requested_at,
        expires_at_ms: expMs,
        nama_siswa: payload.nama_siswa,
        device_label: payload.device_label,
      };
      localStorage.setItem(RESET_REQ_KEY, JSON.stringify(reqObj));
      setResetRequest(reqObj);
      setResetRemainingMs(Math.max(0, expMs - nowMs));
      Swal.fire({
        icon: "success",
        title: "Request Terkirim",
        text: "Menunggu persetujuan guru di dashboard (berlaku 5 menit).",
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Gagal Mengirim Request",
        text: "Periksa koneksi internet atau endpoint Apps Script.",
      });
    } finally {
      setSendingResetReq(false);
    }
  }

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

      const qrKelas = String(parsed.id_kelas).trim().toLowerCase();
      const lockedKelas = String(lockedKelasId || "").trim().toLowerCase();
      if (lockedKelas && qrKelas !== lockedKelas) {
        const res = await Swal.fire({
          icon: "warning",
          title: "Kelas Tidak Sesuai",
          text: `Perangkat ini terkunci untuk kelas ${activeKelasLabel}. Ajukan request reset ke guru jika ingin pindah kelas.`,
          showCancelButton: true,
          confirmButtonText: "Request Reset ke Guru",
          cancelButtonText: "Tutup",
          confirmButtonColor: "#1F1512",
        });
        if (res.isConfirmed) {
          navigateTo("settings");
          handleRequestResetToTeacher(String(parsed.id_kelas));
        }
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      const ts = Date.now();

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

      const unlockKey = String(sesiData.unlock_key || "default");
      const lockStorageKey = `absen_lock_${parsed.id_kelas}_${parsed.session_id}_${unlockKey}`;
      const isLockedNow = localStorage.getItem(lockStorageKey) === "true";
      setDeviceLockedForSession(isLockedNow);

      if (isLockedNow) {
        Swal.fire({
          icon: "warning",
          title: "Perangkat Terkunci",
          text: "HP ini sudah digunakan untuk absen pada sesi ini. Ajukan request reset di tab Pengaturan jika ingin scan ulang.",
        });
        return;
      }

      setActiveUnlockKey(unlockKey);
      setQrData(parsed);
      setStep("form");
      setFotoBase64("");

      const sudahIds = new Set(
        (Array.isArray(dataAbsen) ? dataAbsen : [])
          .filter((a) => String(a.status || "").trim().toUpperCase() === "HADIR")
          .map((a) => String(a.id_siswa))
      );
      const availableSiswa = (Array.isArray(dataSiswa) ? dataSiswa : []).filter(
        (s) => !sudahIds.has(String(s.id_siswa))
      );
      setDaftarSiswaAbsen(availableSiswa);

      if (lastSiswa?.id_siswa) {
        const match = availableSiswa.find((s) => String(s.id_siswa) === String(lastSiswa.id_siswa));
        setSelectedSiswaId(match ? String(match.id_siswa) : "");
      } else {
        setSelectedSiswaId("");
      }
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

      const lockStorageKey = `absen_lock_${qrData.id_kelas}_${qrData.session_id}_${activeUnlockKey}`;
      localStorage.setItem(lockStorageKey, "true");
      setDeviceLockedForSession(true);

      const kelasIdStr = String(qrData.id_kelas);
      const profile = {
        id_siswa: String(selectedSiswaId),
        nama_siswa: siswaObj?.nama_siswa || "Siswa",
        nis: siswaObj?.nis || "-",
        id_kelas: kelasIdStr,
        nama_kelas: qrData.nama_kelas || kelasIdStr,
      };
      localStorage.setItem("siswa_last_profile", JSON.stringify(profile));
      setLastSiswa(profile);
      setSelectedKelas(kelasIdStr);
      loadRiwayatSaya(profile);
      loadMyRank(profile);
      loadKelompokData(true);
      setSuccessInfo({ ...profile, tanggal, jam });
      setStep("success");
    } catch {
      Swal.fire({ icon: "error", title: "Koneksi bermasalah", text: "Silakan coba beberapa saat lagi." });
    } finally {
      setSubmitting(false);
    }
  }

  function navigateTo(target, opts = {}) {
    if (target === "settings" && !lastSiswa) return;
    if (target === menu && target !== "absen" && !opts.tugas) return;
    stopScanner();
    stopCamera();
    if (target === "absen") setStep("scan");
    if (lockedKelasId) setSelectedKelas(lockedKelasId);
    if (target === "riwayat" && lastSiswa) {
      loadRiwayatSaya(lastSiswa);
      loadMyRank(lastSiswa);
    }
    if (target === "home" && lastSiswa) {
      loadMyRank(lastSiswa);
      loadKelompokData(true);
    }
    setSelectedTugasMenuSiswa(opts.tugas || null);
    setActiveKelompokModal(null);

    if (tabTimerRef.current) clearTimeout(tabTimerRef.current);
    setMenu(target);
    setTabSwitching(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    tabTimerRef.current = setTimeout(() => setTabSwitching(false), 260);
  }

  const siswaById = useMemo(
    () => Object.fromEntries(siswaKelas.map((s) => [String(s.id_siswa), s])),
    [siswaKelas]
  );

  const currentStudentId = lastSiswa?.id_siswa ? String(lastSiswa.id_siswa) : "";

  const isMemberMe = (anggotaIds = [], memberObj = null) => {
    if (currentStudentId && anggotaIds.includes(currentStudentId)) return true;
    if (memberObj && currentStudentId && String(memberObj.id) === currentStudentId) return true;
    const myName = String(lastSiswa?.nama_siswa || "").trim().toLowerCase();
    if (myName && memberObj?.nama && String(memberObj.nama).trim().toLowerCase() === myName) {
      return true;
    }
    return false;
  };

  function getKelompokDetailById(idKelompok) {
    const klp = kelompokList.find((k) => String(k.id_kelompok) === String(idKelompok));
    const info = parseTugasAndKelompok(klp?.nama_kelompok || "");
    const riwayat = nilaiKelompokList.filter((n) => String(n.id_kelompok) === String(idKelompok));
    const totalNilai = riwayat.reduce((sum, r) => sum + safeNum(r.nilai), 0);
    const anggota = (klp?.anggota_ids || []).map((id) => ({
      id: String(id),
      nama: siswaById[String(id)]?.nama_siswa || `ID ${id}`,
      nis: siswaById[String(id)]?.nis || "-",
    }));
    const isMyGroup =
      (currentStudentId && (klp?.anggota_ids || []).includes(currentStudentId)) ||
      anggota.some((a) => isMemberMe(klp?.anggota_ids || [], a));
    return {
      id_kelompok: String(idKelompok),
      nama_kelompok: info.kelompok,
      nama_tugas: info.tugas,
      anggota,
      riwayat,
      total_nilai: totalNilai,
      isMyGroup,
    };
  }

  const myGroupsList = useMemo(() => {
    if (!lastSiswa?.id_siswa && !lastSiswa?.nama_siswa) return [];
    return kelompokList
      .map((k) => getKelompokDetailById(k.id_kelompok))
      .filter((d) => d.isMyGroup);
  }, [kelompokList, siswaById, nilaiKelompokList, lastSiswa]);

  const daftarTugasKelompok = useMemo(
    () => Array.from(new Set(kelompokList.map((k) => parseTugasAndKelompok(k.nama_kelompok).tugas).filter(Boolean))),
    [kelompokList]
  );

  const daftarTugasMenuSiswa = useMemo(() => {
    return Array.from(
      kelompokList
        .reduce((map, k) => {
          const info = parseTugasAndKelompok(k.nama_kelompok);
          const detail = getKelompokDetailById(k.id_kelompok);
          if (!map.has(info.tugas)) {
            map.set(info.tugas, { nama_tugas: info.tugas, jumlah_kelompok: 0, myGroupName: null });
          }
          const entry = map.get(info.tugas);
          entry.jumlah_kelompok += 1;
          if (detail.isMyGroup) entry.myGroupName = detail.nama_kelompok;
          return map;
        }, new Map())
        .values()
    );
  }, [kelompokList, siswaById, nilaiKelompokList, lastSiswa]);

  const kelompokDalamTugasSiswa = useMemo(() => {
    if (!selectedTugasMenuSiswa) return [];
    const list = kelompokList
      .filter((k) => parseTugasAndKelompok(k.nama_kelompok).tugas === selectedTugasMenuSiswa)
      .map((k) => getKelompokDetailById(k.id_kelompok))
      .filter((detail) => {
        if (!searchKelompok.trim()) return true;
        const q = searchKelompok.toLowerCase();
        return (
          detail.nama_kelompok.toLowerCase().includes(q) ||
          detail.anggota.some((a) => a.nama.toLowerCase().includes(q))
        );
      });
    if (!searchKelompok.trim()) {
      return [...list].sort((a, b) => Number(b.isMyGroup) - Number(a.isMyGroup));
    }
    return list;
  }, [selectedTugasMenuSiswa, kelompokList, searchKelompok, siswaById, nilaiKelompokList, lastSiswa]);

  const myActiveGroupInTugas = useMemo(
    () => kelompokDalamTugasSiswa.find((g) => g.isMyGroup) || null,
    [kelompokDalamTugasSiswa]
  );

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
        isMyGroup: detail.isMyGroup,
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

  const allNilaiMap = allNilaiList.reduce((acc, item) => {
    const key = `${item.id_kelas}-${item.id_siswa}`;
    acc[key] = (acc[key] || 0) + safeNum(item.nilai);
    return acc;
  }, {});

  const topAllKey = useMemo(() => {
    const entries = Object.entries(allNilaiMap);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }, [allNilaiMap]);

  const leaderboard = useMemo(() => {
    const ranked = allSiswa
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
      .sort((a, b) => b.total_nilai - a.total_nilai || a.nama_siswa.localeCompare(b.nama_siswa))
      .map((r, i, arr) => ({ ...r, rank: i + 1, totalCount: arr.length }));

    if (!searchRank.trim()) return ranked;
    const q = searchRank.toLowerCase();
    return ranked.filter((r) => r.nama_siswa.toLowerCase().includes(q));
  }, [allSiswa, nilaiMap, kelasNameMap, searchRank]);

  const riwayatStats = useMemo(() => {
    const nilaiArr = Array.isArray(riwayatData?.nilai) ? riwayatData.nilai : [];
    const total = safeNum(riwayatData?.total_nilai);
    const count = nilaiArr.length;
    const avg = count > 0 ? (total / count).toFixed(1) : "0.0";
    const highest = count > 0 ? Math.max(...nilaiArr.map((n) => safeNum(n.nilai))) : 0;
    const sum = riwayatData?.summary || {};
    const hadir = safeNum(sum.HADIR);
    const izin = safeNum(sum.IZIN);
    const sakit = safeNum(sum.SAKIT);
    const alfa = safeNum(sum["TIDAK HADIR"]) + safeNum(sum.ALFA);
    const totalHari = hadir + izin + sakit + alfa;
    const attendanceRate = totalHari > 0 ? Math.round((hadir / totalHari) * 100) : 0;
    return { count, avg, highest, hadir, izin, sakit, alfa, attendanceRate };
  }, [riwayatData]);

  const isTopAllUser = myRank.all === 1;
  const isTopClassUser = myRank.kelas === 1;
  const isRelegationClassUser = Boolean(
    myRank.kelas && myRank.kelas > getRelegationCutoff(myRank.totalKelas, "kelas")
  );
  const isRelegationAllUser = Boolean(
    myRank.all && myRank.all > getRelegationCutoff(myRank.totalAll, "semua")
  );

  const menuMeta = {
    home: { title: "Portal Siswa", sub: "Absensi QR • Rank • Kelompok" },
    absen: { title: "Absensi QR", sub: "Scan QR guru & verifikasi selfie" },
    leaderboard: { title: "Leaderboard", sub: "Peringkat total nilai siswa" },
    kelompok: { title: "Daftar Kelompok", sub: "Pembagian tim & anggota tugas" },
    nilai_kelompok: { title: "Nilai Kelompok", sub: "Peringkat kelompok per tugas" },
    riwayat: { title: "Riwayat & Statistik", sub: "Rekap nilai, rata-rata & kehadiran" },
    settings: { title: "Pengaturan", sub: "Perangkat, kunci kelas & request reset" },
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
      {/* ========== SIDEBAR ESPRESSO ========== */}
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

          {lastSiswa && (
            <button
              onClick={() => navigateTo("settings")}
              className={`w-full flex items-center gap-3.5 px-4 py-3 2xl:py-4 rounded-2xl text-sm 2xl:text-lg font-bold transition-all duration-200 ${
                menu === "settings"
                  ? "bg-[#E8C9A6] text-[#1F1512] shadow-lg"
                  : "text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              <Settings size={20} strokeWidth={menu === "settings" ? 2.6 : 2} />
              <span>Pengaturan</span>
            </button>
          )}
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
          <div className="max-w-5xl 2xl:max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden w-11 h-11 rounded-2xl bg-[#E8C9A6] flex items-center justify-center shadow-md shrink-0">
                <AppLogo />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg lg:text-2xl 2xl:text-3xl font-extrabold tracking-tight leading-tight truncate">
                  {menuMeta.title}
                </h1>
                <p className="text-[11px] lg:text-xs 2xl:text-sm text-[#E8C9A6]/90 lg:text-slate-500 font-medium mt-0.5 truncate">
                  {menuMeta.sub}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {lastSiswa && (
                <button
                  type="button"
                  onClick={() => navigateTo("settings")}
                  className={`lg:hidden p-2.5 rounded-xl border transition ${
                    menu === "settings"
                      ? "bg-[#E8C9A6] text-[#1F1512] border-[#E8C9A6]"
                      : "bg-white/10 text-[#E8C9A6] border-white/15 hover:bg-white/20"
                  }`}
                  aria-label="Pengaturan"
                >
                  <Settings size={17} />
                </button>
              )}
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 lg:bg-emerald-50 border border-emerald-400/40 lg:border-emerald-200 text-emerald-300 lg:text-emerald-700 text-[10px] 2xl:text-xs font-extrabold tracking-wider flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                LIVE
              </span>
            </div>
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
                  else if (menu === "kelompok" || menu === "nilai_kelompok") loadKelompokData(false);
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
                    <div
                      className={`p-5 2xl:p-7 rounded-3xl bg-white border shadow-[0_12px_32px_rgba(15,23,42,0.08)] space-y-4 ${
                        isTopAllUser
                          ? "border-amber-400 animate-top-all-aura"
                          : isTopClassUser
                          ? "border-[#C8A27A] animate-top-class-pulse"
                          : isRelegationClassUser || isRelegationAllUser
                          ? "border-rose-300 animate-relegation-drop"
                          : "border-slate-200/80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            {isTopAllUser && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black">
                                <Sparkles size={11} /> TOP ALL CLASS
                              </span>
                            )}
                            {isTopClassUser && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1F1512] text-[#E8C9A6] text-[10px] font-black">
                                <Crown size={11} /> TOP CLASS
                              </span>
                            )}
                            {(isRelegationClassUser || isRelegationAllUser) && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black animate-pulse">
                                <TrendingDown size={14} /> Anda berada di zona rawan.<br></br> perbaiki nilai agar peringkatmu jadi lebih bagus kawan
                              </span>
                            )}
                          </div>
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

                      <div className="grid grid-cols-3 gap-2.5 pt-3.5 border-t border-slate-100">
                        <button type="button" onClick={() => navigateTo("riwayat")} className="text-left group">
                          <span className="text-[10px] 2xl:text-xs font-semibold text-slate-500 block">Total Poin</span>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span className="text-xl 2xl:text-3xl font-black text-slate-900 tabular-nums group-hover:text-[#8C6239] transition">
                              {riwayatData?.total_nilai ?? 0}
                            </span>
                            <span className="text-[11px] font-bold text-slate-400">pts</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (lastSiswa) setSelectedKelas(String(lastSiswa.id_kelas));
                            setRankScope("kelas");
                            navigateTo("leaderboard");
                          }}
                          className={`text-left pl-3 border-l border-slate-100 rounded-xl ${
                            isRelegationClassUser ? "bg-rose-50/70 p-1.5" : ""
                          }`}
                        >
                          <span className="text-[10px] 2xl:text-xs font-semibold text-slate-500 block">Top Class</span>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span
                              className={`text-xl 2xl:text-3xl font-black tabular-nums ${
                                isTopClassUser
                                  ? "text-[#A06B3E]"
                                  : isRelegationClassUser
                                  ? "text-rose-600"
                                  : "text-slate-900"
                              }`}
                            >
                              {myRank.kelas ? `#${myRank.kelas}` : "-"}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400">
                              /{myRank.totalKelas || "-"}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setRankScope("semua");
                            navigateTo("leaderboard");
                          }}
                          className={`text-left pl-3 border-l border-slate-100 rounded-xl ${
                            isRelegationAllUser ? "bg-rose-50/70 p-1.5" : ""
                          }`}
                        >
                          <span className="text-[10px] 2xl:text-xs font-semibold text-slate-500 block">Top All Class</span>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span
                              className={`text-xl 2xl:text-3xl font-black tabular-nums ${
                                isTopAllUser
                                  ? "text-amber-600"
                                  : isRelegationAllUser
                                  ? "text-rose-600"
                                  : "text-slate-900"
                              }`}
                            >
                              {myRank.all ? `#${myRank.all}` : "-"}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400">
                              /{myRank.totalAll || "-"}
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
                          { label: "Hadir", val: riwayatStats.hadir, cls: "bg-emerald-50 text-emerald-700 border-emerald-200/70" },
                          { label: "Izin", val: riwayatStats.izin, cls: "bg-sky-50 text-sky-700 border-sky-200/70" },
                          { label: "Sakit", val: riwayatStats.sakit, cls: "bg-amber-50 text-amber-700 border-amber-200/70" },
                          { label: "Alfa", val: riwayatStats.alfa, cls: "bg-rose-50 text-rose-700 border-rose-200/70" },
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
                    {/* RINGKASAN KELOMPOK SAYA DI HOME */}
                    {lastSiswa && (
                      <div className="p-4 rounded-2xl 2xl:rounded-3xl bg-[#FBF5EA] border border-[#DFC49C] shadow-sm space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs 2xl:text-sm font-extrabold text-[#241911] flex items-center gap-1.5">
                            <Users size={15} className="text-[#8C6239]" /> Kelompok Kamu
                          </h3>
                          <button
                            type="button"
                            onClick={() => navigateTo("kelompok")}
                            className="text-[11px] font-bold text-[#8C6239] hover:underline"
                          >
                            Buka Tab Tim
                          </button>
                        </div>

                        {myGroupsList.length === 0 ? (
                          <p className="text-[11px] text-[#6B5441]">
                            Kamu belum terdaftar di kelompok mana pun untuk kelas ini.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {myGroupsList.slice(0, 2).map((g) => (
                              <button
                                key={g.id_kelompok}
                                type="button"
                                onClick={() => navigateTo("kelompok", { tugas: g.nama_tugas })}
                                className="w-full text-left p-3 rounded-xl bg-white border border-[#E7D6BC] hover:border-[#C8A27A] transition space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-extrabold text-[#1F1512] truncate">
                                    {g.nama_kelompok}
                                  </span>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F5ECE1] text-[#3E2723] shrink-0">
                                    {g.nama_tugas}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500 line-clamp-2">
                                  {g.anggota.map((a) => a.nama).join(", ")}
                                </p>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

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

              {/* KELAS AKTIF (TERKUNCI JIKA SUDAH ABSEN) */}
              {(menu === "leaderboard" || menu === "kelompok" || menu === "nilai_kelompok") && (
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div className="w-full sm:w-auto">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      {isKelasLocked ? "Kelas Terkunci" : "Kelas Aktif"}
                    </label>
                    {isKelasLocked ? (
                      <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F5ECE1] border border-[#E6D5C3] text-sm font-extrabold text-[#3E2723] shadow-sm">
                        <Lock size={14} className="text-[#8C6239]" />
                        <span>{activeKelasLabel}</span>
                      </div>
                    ) : (
                      <select
                        value={selectedKelas}
                        onChange={(e) => setSelectedKelas(e.target.value)}
                        className="w-full sm:w-64 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[#C8A27A]"
                      >
                        {daftarKelas.map((k) => (
                          <option key={k.id_kelas} value={k.id_kelas}>
                            {k.nama_kelas} ({k.tahun_ajaran})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => (menu === "leaderboard" ? loadLeaderboard() : loadKelompokData(false))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm text-xs font-bold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
                  >
                    <RefreshCw size={14} className={loadingData ? "animate-spin" : ""} /> Muat Ulang
                  </button>
                </div>
              )}

              {/* ========== KELOMPOK ========== */}
              {menu === "kelompok" && (
                <div className="space-y-4">
                  <AnimatedSegmentedSwitch
                    value="kelompok"
                    onChange={(val) => navigateTo(val)}
                    options={[
                      { value: "kelompok", label: "Daftar Tim", icon: Users },
                      { value: "nilai_kelompok", label: "Nilai Tim", icon: Award },
                    ]}
                  />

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
                          onClick={() => loadKelompokData(false)}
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
                            className={`text-left p-5 rounded-3xl border shadow-sm flex items-center justify-between gap-3 active:scale-[0.98] transition ${
                              t.myGroupName
                                ? "bg-[#FFFDF8] border-[#D7BA8F] hover:bg-[#FAF3E6]"
                                : "bg-white border-slate-200 hover:bg-[#FAF7F2]"
                            }`}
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
                                {t.myGroupName && (
                                  <span className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full bg-[#1F1512] text-[#E8C9A6] text-[10px] font-bold">
                                    Kamu di {t.myGroupName}
                                  </span>
                                )}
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

                      {/* BANNER HIGHLIGHT KELOMPOK KAMU */}
                      {myActiveGroupInTugas ? (
                        <section className="rounded-3xl border border-[#D6B98C] bg-[#FBF5EA] p-4 shadow-sm space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-[#2C1E14] px-2.5 py-0.5 text-[10px] font-extrabold text-[#F6E7CF] uppercase tracking-wide">
                                Kelompok Kamu
                              </span>
                              <h2 className="text-sm sm:text-base font-black text-[#241911]">
                                {myActiveGroupInTugas.nama_kelompok}
                              </h2>
                              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#4A3525] border border-[#E5D5BC]">
                                {myActiveGroupInTugas.total_nilai} pts
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                document
                                  .getElementById(`group-card-${myActiveGroupInTugas.id_kelompok}`)
                                  ?.scrollIntoView({ behavior: "smooth", block: "center" });
                              }}
                              className="rounded-xl border border-[#CBB089] bg-white px-3 py-1.5 text-[11px] font-bold text-[#2C1E14] hover:bg-[#F4EAD8] transition"
                            >
                              Fokus ke kartu
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {myActiveGroupInTugas.anggota.map((m) => {
                              const isMe = isMemberMe([], m);
                              return (
                                <span
                                  key={m.id}
                                  className={
                                    isMe
                                      ? "rounded-full bg-[#2C1E14] px-3 py-1 text-[11px] font-bold text-[#F7E8CF]"
                                      : "rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#4B3A2C] border border-[#E7DAC6]"
                                  }
                                >
                                  {m.nama} {isMe ? "(Kamu)" : ""}
                                </span>
                              );
                            })}
                          </div>
                        </section>
                      ) : lastSiswa ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-500">
                          Kamu belum terdaftar di kelompok mana pun pada tugas <span className="font-bold text-slate-700">{selectedTugasMenuSiswa}</span>.
                        </div>
                      ) : null}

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
                        {kelompokDalamTugasSiswa.map((detail) => (
                          <button
                            key={detail.id_kelompok}
                            id={`group-card-${detail.id_kelompok}`}
                            type="button"
                            onClick={() => setActiveKelompokModal(detail)}
                            className={`text-left p-4 rounded-3xl border shadow-sm space-y-3 active:scale-[0.98] transition ${
                              detail.isMyGroup
                                ? "bg-[#FFFDF8] border-2 border-[#C9A36A] ring-2 ring-[#E8D2AE]/60"
                                : "bg-white border-slate-200 hover:border-[#C8A27A]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <h3 className="font-extrabold text-sm text-slate-900">{detail.nama_kelompok}</h3>
                                {detail.isMyGroup && (
                                  <span className="px-2 py-0.5 rounded-md bg-[#F3E4C8] text-[#5A3B18] text-[10px] font-extrabold">
                                    Kelompokmu
                                  </span>
                                )}
                              </div>
                              <span className="px-2.5 py-1 rounded-xl bg-[#F5ECE1] text-[#3E2723] font-black text-xs shrink-0">
                                {detail.total_nilai} pts
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-2">
                              {detail.anggota.map((a) => a.nama).join(", ")}
                            </p>
                            <div className="flex items-center -space-x-2 pt-1">
                              {detail.anggota.slice(0, 4).map((a) => {
                                const isMe = isMemberMe([], a);
                                return (
                                  <div
                                    key={a.id}
                                    title={a.nama}
                                    className={`w-7 h-7 rounded-full text-[10px] font-bold flex items-center justify-center ring-2 ${
                                      isMe
                                        ? "bg-[#E8C9A6] text-[#1F1512] ring-[#2C1E14]"
                                        : "bg-[#1F1512] text-[#E8C9A6] ring-white"
                                    }`}
                                  >
                                    {getInitials(a.nama)}
                                  </div>
                                );
                              })}
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ========== NILAI KELOMPOK ========== */}
              {menu === "nilai_kelompok" && (
                <div className="space-y-4">
                  <AnimatedSegmentedSwitch
                    value="nilai_kelompok"
                    onChange={(val) => navigateTo(val)}
                    options={[
                      { value: "kelompok", label: "Daftar Tim", icon: Users },
                      { value: "nilai_kelompok", label: "Nilai Tim", icon: Award },
                    ]}
                  />

                  <div className="max-w-sm p-4 rounded-2xl bg-white border border-[#E6D5C3] shadow-sm space-y-2">
                    <label className="text-[10px] font-extrabold text-[#8C6239] uppercase tracking-wider flex items-center gap-1.5">
                      <ClipboardList size={13} /> Pilih Tugas
                    </label>
                    <div className="relative">
                      <select
                        value={selectedTugasKelompok}
                        onChange={(e) => setSelectedTugasKelompok(e.target.value)}
                        className="w-full appearance-none pl-4 pr-10 py-3 rounded-xl bg-[#FAF7F2] border border-[#C8A27A] text-sm font-extrabold text-[#1F1512] outline-none focus:ring-4 focus:ring-[#E8C9A6]/50 cursor-pointer"
                      >
                        <option value="ALL">Semua Tugas</option>
                        {daftarTugasKelompok.map((tugas) => (
                          <option key={tugas} value={tugas}>
                            {tugas}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={18} className="text-[#8C6239] pointer-events-none absolute right-3.5 top-3.5" />
                    </div>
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
                            className={`w-full text-left px-4 py-3.5 rounded-2xl border shadow-sm flex items-center justify-between active:scale-[0.98] transition ${
                              row.isMyGroup
                                ? "bg-[#FFFDF8] border-[#C9A36A] ring-1 ring-[#E8D2AE]"
                                : "bg-white border-slate-200"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-black w-7 text-center text-slate-400">#{idx + 4}</span>
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold uppercase text-[#8C6239] block truncate">
                                  {row.nama_tugas}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <p className="font-bold text-slate-900 text-sm truncate">{row.nama_kelompok}</p>
                                  {row.isMyGroup && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#F3E4C8] text-[#5A3B18] text-[9px] font-extrabold shrink-0">
                                      Kelompokmu
                                    </span>
                                  )}
                                </div>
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-white border border-[#E6D5C3] flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#8C6239] block">Top Class</span>
                        <p className="text-sm font-extrabold text-slate-900 truncate">
                          {myRank.topClassName || leaderboard[0]?.nama_siswa || "-"}
                        </p>
                      </div>
                      <Crown size={18} className="text-[#8C6239]" />
                    </div>
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-amber-800 block">Top All Class</span>
                        <p className="text-sm font-extrabold text-amber-950 truncate">
                          {myRank.topAllName || "-"}
                        </p>
                      </div>
                      <Sparkles size={18} className="text-amber-600" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <AnimatedSegmentedSwitch
                      value={rankScope}
                      onChange={setRankScope}
                      options={[
                        { value: "kelas", label: "Top Class", icon: Crown },
                        { value: "semua", label: "Top All Class", icon: Sparkles },
                      ]}
                    />

                    <div className="relative w-full sm:w-64">
                      <Search size={14} className="absolute left-3.5 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Cari nama siswa..."
                        value={searchRank}
                        onChange={(e) => setSearchRank(sanitizeSearch(e.target.value))}
                        className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm text-xs outline-none focus:ring-2 focus:ring-[#C8A27A]"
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
                        <PodiumTop3
                          items={leaderboard.slice(0, 3)}
                          type="siswa"
                          topAllId={topAllKey}
                        />
                      </div>
                      <div className="lg:col-span-7 space-y-2">
                        {leaderboard.slice(3).map((row, idx) => {
                          const key = `${row.id_kelas}-${row.id_siswa}`;
                          const isTopAll = key === topAllKey;
                          const zone = getRankZone(row.rank, row.totalCount, rankScope);
                          const prevRow = leaderboard[idx + 2];
                          const showZoneDivider =
                            zone === "relegation" &&
                            prevRow &&
                            getRankZone(prevRow.rank, prevRow.totalCount, rankScope) !== "relegation";

                          return (
                            <div key={key} className="space-y-2">
                              {showZoneDivider && (
                                <div className="flex items-center gap-2 py-1">
                                  <span className="h-px flex-1 bg-rose-200" />
                                  <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black tracking-wide">
                                    ZONA RAWAN ({rankScope === "semua" ? "10" : "3"} TERBAWAH)
                                  </span>
                                  <span className="h-px flex-1 bg-rose-200" />
                                </div>
                              )}
                              <div
                                className={`px-4 py-3 rounded-2xl border shadow-sm flex items-center justify-between text-xs 2xl:text-base ${
                                  isTopAll
                                    ? "bg-amber-50 border-amber-400 animate-top-all-aura"
                                    : zone === "relegation"
                                    ? "bg-rose-50/80 border-rose-300 animate-relegation-drop"
                                    : "bg-white border-slate-200"
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span
                                    className={`font-black w-8 text-center shrink-0 ${
                                      zone === "relegation" ? "text-rose-600" : "text-slate-400"
                                    }`}
                                  >
                                    #{row.rank}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <p className="font-bold text-slate-900 truncate">{row.nama_siswa}</p>
                                      {zone === "relegation" && (
                                        <span className="px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black shrink-0">
                                          Zona Rawan
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-slate-500">
                                      {rankScope === "semua" ? `${row.nama_kelas} • ` : ""}
                                      {row.jumlah_tugas} penilaian
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`px-2.5 py-1 rounded-xl font-bold ${
                                    zone === "relegation"
                                      ? "bg-rose-100 text-rose-700"
                                      : "bg-amber-50 text-amber-800"
                                  }`}
                                >
                                  {row.total_nilai}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ========== RIWAYAT & STATISTIK LENGKAP ========== */}
              {menu === "riwayat" && (
                <div className="max-w-3xl space-y-4">
                  {!lastSiswa ? (
                    <div className="py-12 px-6 text-center rounded-3xl bg-white border border-dashed border-slate-300 space-y-3">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
                        <History size={28} />
                      </div>
                      <h3 className="font-bold text-sm text-slate-800">Belum Ada Statistik & Riwayat</h3>
                      <p className="text-xs text-slate-500">Lakukan absensi minimal 1 kali di perangkat ini agar statistik tersimpan.</p>
                      <button
                        onClick={() => navigateTo("absen")}
                        className="px-4 py-2.5 rounded-xl bg-[#1F1512] text-white text-xs font-bold shadow-md"
                      >
                        Scan QR Sekarang
                      </button>
                    </div>
                  ) : loadingData ? (
                    <>
                      <CoffeeBrewLoader label="Menyeduh statistik kamu..." />
                      <SkeletonList count={4} />
                    </>
                  ) : (
                    <>
                      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0">
                          <h2 className="font-extrabold text-slate-900 text-base">{lastSiswa.nama_siswa}</h2>
                          <p className="text-xs text-slate-500">
                            {lastSiswa.nama_kelas} • NIS: {lastSiswa.nis}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className="text-2xl font-black text-slate-900">{riwayatData?.total_nilai ?? 0}</span>
                            <span className="text-[10px] font-bold text-slate-400 block">total poin</span>
                          </div>
                          <div className="text-right pl-4 border-l border-slate-100">
                            <span className="text-2xl font-black text-emerald-600">{riwayatStats.attendanceRate}%</span>
                            <span className="text-[10px] font-bold text-slate-400 block">kehadiran</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Rata-rata Nilai</span>
                          <span className="text-xl font-black text-slate-900 mt-1 block">{riwayatStats.avg}</span>
                        </div>
                        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Nilai Tertinggi</span>
                          <span className="text-xl font-black text-[#8C6239] mt-1 block">{riwayatStats.highest}</span>
                        </div>
                        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Jumlah Penilaian</span>
                          <span className="text-xl font-black text-slate-900 mt-1 block">{riwayatStats.count}</span>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm grid grid-cols-4 gap-2 text-center">
                        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                          <span className="text-base font-black block">{riwayatStats.hadir}</span>
                          <span className="text-[10px] font-bold">Hadir</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
                          <span className="text-base font-black block">{riwayatStats.izin}</span>
                          <span className="text-[10px] font-bold">Izin</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
                          <span className="text-base font-black block">{riwayatStats.sakit}</span>
                          <span className="text-[10px] font-bold">Sakit</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700">
                          <span className="text-base font-black block">{riwayatStats.alfa}</span>
                          <span className="text-[10px] font-bold">Alfa</span>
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

              {/* ========== PENGATURAN & REQUEST RESET KE GURU ========== */}
              {menu === "settings" && lastSiswa && (
                <div className="max-w-2xl space-y-4">
                  <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#F5ECE1] text-[#3E2723] flex items-center justify-center">
                        <Smartphone size={22} />
                      </div>
                      <div>
                        <h2 className="font-extrabold text-sm text-slate-900">Informasi Perangkat & Kunci</h2>
                        <p className="text-[11px] text-slate-500">{deviceLabel}</p>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5 text-slate-600">
                      <p>
                        <span className="font-bold text-slate-800">Device ID:</span>{" "}
                        <span className="font-mono text-[11px]">{deviceId}</span>
                      </p>
                      <p>
                        <span className="font-bold text-slate-800">Profil Terikat:</span>{" "}
                        {lastSiswa ? `${lastSiswa.nama_siswa} (${lastSiswa.nis})` : "Belum ada"}
                      </p>
                      <p>
                        <span className="font-bold text-slate-800">Kelas Terkunci:</span>{" "}
                        {isKelasLocked ? activeKelasLabel : "Tidak terkunci"}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 rounded-3xl bg-white border border-[#E6D5C3] shadow-sm space-y-3">
                    <h3 className="font-extrabold text-sm text-slate-900">Request Reset Perangkat ke Guru</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Reset tidak bisa dilakukan sepihak. Ajukan permintaan ke guru—di dashboard guru akan tampil nama perangkat dan nama siswa di sesi ini. Jika disetujui, HP ini otomatis ter-reset.
                    </p>

                    {resetRequest && (
                      <div
                        className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-2 ${
                          resetRequest.status === "APPROVED"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : resetRequest.status === "REJECTED"
                            ? "bg-rose-50 border-rose-200 text-rose-800"
                            : resetRequest.status === "EXPIRED"
                            ? "bg-stone-100 border-stone-200 text-stone-700"
                            : "bg-amber-50 border-amber-200 text-amber-900"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {resetRequest.status === "APPROVED" ? (
                            <Check size={16} />
                          ) : resetRequest.status === "REJECTED" ? (
                            <Ban size={16} />
                          ) : (
                            <Clock
                              size={16}
                              className={resetRequest.status === "PENDING" ? "animate-spin" : ""}
                            />
                          )}
                          <div>
                            <p className="font-extrabold">Status: {resetRequest.status}</p>
                            <p className="text-[10px] opacity-80">
                              {resetRequest.nama_siswa} • {resetRequest.device_label}
                            </p>
                            {resetRequest.note && (
                              <p className="text-[10px] font-semibold mt-0.5">
                                Catatan: {resetRequest.note}
                              </p>
                            )}
                          </div>
                        </div>
                        {resetRequest.status === "PENDING" && (
                          <span className="font-mono font-black tabular-nums px-2 py-0.5 rounded-md bg-amber-200/70 shrink-0">
                            {formatCountdown(resetRemainingMs)}
                          </span>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={sendingResetReq || resetRequest?.status === "PENDING"}
                      onClick={() => handleRequestResetToTeacher()}
                      className="w-full py-3.5 rounded-2xl bg-[#1F1512] disabled:opacity-50 text-[#E8C9A6] font-extrabold text-xs flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition"
                    >
                      <Send size={15} />
                      {resetRequest?.status === "PENDING"
                        ? `Menunggu Persetujuan Guru... (${formatCountdown(resetRemainingMs)})`
                        : sendingResetReq
                        ? "Mengirim Request..."
                        : resetRequest?.status === "REJECTED" || resetRequest?.status === "EXPIRED"
                        ? "Ajukan Ulang Request Reset ke Guru"
                        : "Request Reset ke Guru"}
                    </button>
                  </div>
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
                              {isKelasLocked
                                ? `Terkunci untuk ${activeKelasLabel}`
                                : "Arahkan kamera ke QR Code guru"}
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

                      <SearchableStudentDropdown
                        students={daftarSiswaAbsen}
                        value={selectedSiswaId}
                        onChange={setSelectedSiswaId}
                        lockedProfile={deviceLockedForSession || isKelasLocked ? lastSiswa : null}
                      />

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
                        Lihat Statistik & Riwayat Saya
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
                {activeKelompokModal.anggota.map((a) => {
                  const isMe = isMemberMe([], a);
                  return (
                    <div
                      key={a.id}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border ${
                        isMe
                          ? "bg-[#FBF5EA] border-[#C9A36A]"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                          isMe
                            ? "bg-[#2C1E14] text-[#E8C9A6]"
                            : "bg-[#F5ECE1] text-[#3E2723]"
                        }`}
                      >
                        {getInitials(a.nama)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">
                          {a.nama} {isMe ? "(Kamu)" : ""}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono">NIS: {a.nis}</p>
                      </div>
                    </div>
                  );
                })}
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