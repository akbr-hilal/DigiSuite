"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ShoppingBag,
  Warehouse,
  Wallet,
  Users,
  Building,
  Layers,
  Menu,
  X,
  Store,
  UtensilsCrossed,
  Shirt,
  Wrench,
  HelpCircle,
  ChevronDown,
  Phone,
  Mail,
  MapPin,
  Clock,
  Check,
  Zap,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Server,
  Lock,
  ShieldCheck,
  RefreshCw,
  Loader2,
  UserCheck,
  FileText,
  Scale,
  MessageSquare,
  Factory,
  Stethoscope,
  Code,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  subscriptionPlanApi,
  SubscriptionPlanItem,
} from "@/services/api/subscription-plan-api";

const DEFAULT_PLANS: SubscriptionPlanItem[] = [
  {
    id: "starter-free",
    code: "STARTER_FREE",
    name: "Starter Free",
    priceMonthly: 0,
    priceYearly: 0,
    isTrial: true,
    durationDays: 14,
    gracePeriodDays: 3,
    maxOutlets: 1,
    maxEmployees: 2,
    maxProducts: 100,
    includedModules: ["DIGIPOS", "DIGISTOCK", "CASHDIGI"],
    description: "Paket dasar gratis untuk uji coba usaha baru.",
    isActive: true,
  },
  {
    id: "starter-umkm",
    code: "STARTER_UMKM",
    name: "Starter UMKM",
    priceMonthly: 169000,
    priceYearly: 1690000,
    isTrial: false,
    durationDays: 30,
    gracePeriodDays: 3,
    maxOutlets: 2,
    maxEmployees: 5,
    maxProducts: 500,
    includedModules: ["DIGIPOS", "CASHDIGI"],
    description: "Toko kelontong, booth, warkop, jastip, olshop rumahan",
    isActive: true,
  },
  {
    id: "growth-pro",
    code: "GROWTH_PRO",
    name: "Growth Pro",
    priceMonthly: 269000,
    priceYearly: 2690000,
    isTrial: false,
    durationDays: 30,
    gracePeriodDays: 3,
    maxOutlets: 3,
    maxEmployees: 10,
    maxProducts: 5000,
    includedModules: ["DIGIPOS", "DIGISTOCK", "CASHDIGI", "DIGICRM"],
    description: "Paket terpopuler untuk usaha berkembang dengan multi-cabang.",
    isActive: true,
  },
  {
    id: "enterprise-ultima",
    code: "ENTERPRISE_ULTIMA",
    name: "Enterprise Ultima",
    priceMonthly: 469000,
    priceYearly: 4690000,
    isTrial: false,
    durationDays: 30,
    gracePeriodDays: 3,
    maxOutlets: 999,
    maxEmployees: 9999,
    maxProducts: 99999,
    includedModules: [
      "DIGIPOS",
      "DIGISTOCK",
      "CASHDIGI",
      "DIGICRM",
      "DIGITAX",
      "DIGIHR",
    ],
    description:
      "Akses tanpa batas ke seluruh modul DigitaSuite untuk cabang unlimited.",
    isActive: true,
  },
];

const MODULE_NAMES: Record<string, string> = {
  DIGIPOS: "DigitaPoS (Kasir Kilat & WA)",
  DIGISTOCK: "DigitaStock (Inventori & Opname)",
  CASHDIGI: "DigitaCash (Buku Kas & Rekonsiliasi)",
  DIGICRM: "DigitaCRM (WhatsApp & Member Tier)",
  DIGITAX: "DigitaTax (DPP/PPN 12% & e-Faktur)",
  DIGIHR: "DigitaHR (Presensi & Payroll TER)",
  DIGILEGAL: "DigitaLegal (License Expiry Guard)",
  DIGIPABRIK: "DigitaPabrik (Central Kitchen & BOM)",
  DIGISERVICE: "DigitaService (Servis & SPK)",
  DIGICLINIC: "DigitaClinic (Rekam Medis SatuSehat)",
};

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<"active" | "upcoming">("active");
  const [billingPeriod, setBillingPeriod] = useState<"MONTHLY" | "YEARLY">(
    "MONTHLY",
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>(DEFAULT_PLANS);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadPlans() {
      try {
        setIsLoadingPlans(true);
        const data = await subscriptionPlanApi.getActivePlans();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          const sorted = [...data].sort(
            (a, b) => Number(a.priceMonthly) - Number(b.priceMonthly),
          );
          setPlans(sorted);
        } else if (isMounted) {
          setPlans(DEFAULT_PLANS);
        }
      } catch (err) {
        console.warn(
          "Gagal memuat paket lisensi live, menggunakan paket default:",
          err,
        );
        if (isMounted) {
          setPlans(DEFAULT_PLANS);
        }
      } finally {
        if (isMounted) setIsLoadingPlans(false);
      }
    }
    loadPlans();
    return () => {
      isMounted = false;
    };
  }, []);

  const faqs = [
    {
      q: "Apakah DigitaSuite membutuhkan instalasi hardware atau server khusus?",
      a: "Tidak. DigitaSuite adalah platform cloud murni yang dapat diakses langsung melalui web browser di laptop, tablet, POS terminal Android, maupun smartphone tanpa perlu instalasi server lokal yang rumit.",
    },
    {
      q: "Bagaimana jika koneksi internet di toko kasir sempat terputus?",
      a: "DigitaPoS dirancang dengan arsitektur tangguh. Data transaksi dan keranjang kasir dicadangkan di penyimpanan lokal browser, sehingga operasional kasir tetap berjalan lancar dan data otomatis disinkronkan saat koneksi internet pulih.",
    },
    {
      q: "Apakah ada biaya tambahan untuk integrasi antar-modul (POS, Stok & Kas)?",
      a: "Tidak ada biaya tersembunyi. Integrasi real-time (Event-Driven Auto Sync) antara DigitaPoS, DigitaStock, dan DigitaCash sudah aktif secara otomatis dalam paket lisensi yang Anda pilih.",
    },
    {
      q: "Printer struk dan scanner apa saja yang didukung oleh DigitaPoS?",
      a: "DigitaPoS mendukung seluruh printer thermal kasir standar industri (58mm dan 80mm) baik koneksi Bluetooth, USB, maupun LAN/WiFi, serta semua jenis barcode scanner (USB/Wireless 1D & 2D QR).",
    },
    {
      q: "Apakah saya bisa mencoba DigitaSuite secara gratis sebelum berlangganan?",
      a: "Tentu saja! Semua pengguna baru mendapatkan Free Trial 14 Hari dengan akses penuh ke seluruh fitur dan modul tanpa perlu memasukkan kartu kredit.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200">
      {/* 1. Navbar Header */}
      <header className="sticky top-0 z-50 w-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 h-20 flex items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <Link
            href="#home"
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#00507C] to-[#0093E5] flex items-center justify-center p-2 shadow-lg shadow-[#0093E5]/20 group-hover:scale-105 transition-transform">
              <Image
                src="/logo/logo-digisuite.png"
                alt="DigitaSuite Logo"
                width={36}
                height={36}
                className="w-full h-full object-contain brightness-0 invert"
                priority
              />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center text-2xl font-black tracking-tight leading-none">
                <span className="text-[#00507C] dark:text-[#0093E5]">
                  Digita
                </span>
                <span className="text-[#FF6B00]">Suite</span>
              </div>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">
                Platform Bisnis Terpadu
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-bold text-slate-600 dark:text-slate-300">
            <a href="#home" className="hover:text-[#0093E5] transition-colors">
              Beranda
            </a>
            <a href="#modul" className="hover:text-[#0093E5] transition-colors">
              Modul Solusi
            </a>
            <a
              href="#keunggulan"
              className="hover:text-[#0093E5] transition-colors"
            >
              Keunggulan
            </a>
            <a href="#harga" className="hover:text-[#0093E5] transition-colors">
              Paket Harga
            </a>
            <a
              href="#roadmap"
              className="hover:text-[#0093E5] transition-colors"
            >
              Roadmap
            </a>
            <a href="#faq" className="hover:text-[#0093E5] transition-colors">
              FAQ
            </a>
          </nav>

          {/* Action CTAs & Theme Toggle */}
          <div className="hidden sm:flex items-center gap-3.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#0093E5] dark:hover:text-[#0093E5] hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#FF9446] hover:from-[#e05e00] hover:to-[#e88339] text-white font-extrabold text-xs transition-all shadow-md shadow-[#FF6B00]/25 flex items-center gap-1.5"
            >
              Mulai Gratis <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl px-6 py-5 space-y-4 animate-in slide-in-from-top-2 duration-200">
            <div className="flex flex-col space-y-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <a
                href="#home"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-1 hover:text-[#0093E5] transition-colors"
              >
                Beranda
              </a>
              <a
                href="#modul"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-1 hover:text-[#0093E5] transition-colors"
              >
                Modul Solusi
              </a>
              <a
                href="#keunggulan"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-1 hover:text-[#0093E5] transition-colors"
              >
                Keunggulan
              </a>
              <a
                href="#harga"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-1 hover:text-[#0093E5] transition-colors"
              >
                Paket Harga
              </a>
              <a
                href="#roadmap"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-1 hover:text-[#0093E5] transition-colors"
              >
                Roadmap
              </a>
              <a
                href="#faq"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-1 hover:text-[#0093E5] transition-colors"
              >
                FAQ
              </a>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
              <Link
                href="/login"
                className="w-full text-center py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"
              >
                Masuk ke Akun
              </Link>
              <Link
                href="/register"
                className="w-full text-center py-2.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#FF9446] text-white font-bold text-xs shadow-md"
              >
                Mulai Uji Coba Gratis
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section (#home) */}
      <section
        id="home"
        className="relative pt-12 pb-20 px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto scroll-mt-24"
      >
        <div className="text-center space-y-6 max-w-4xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0093E5]/10 dark:bg-[#0093E5]/20 border border-[#0093E5]/30 text-[#00507C] dark:text-[#0093E5] text-xs font-bold shadow-sm">
            <Sparkles className="w-4 h-4 text-[#FF6B00] animate-pulse" />
            <span>Fase 1 Ready: Ekosistem Otomatis Terintegrasi</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            Kelola Penjualan, Stok & Keuangan dalam{" "}
            <span className="bg-gradient-to-r from-[#00507C] via-[#0093E5] to-[#FF6B00] bg-clip-text text-transparent">
              Satu Pintu Portal DigitaSuite
            </span>
          </h1>

          {/* Sub-headline */}
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base lg:text-lg max-w-2xl mx-auto leading-relaxed font-normal">
            Tinggalkan pencatatan manual atau software terpisah yang merepotkan.
            DigitaSuite menyatukan Kasir Cloud (<strong>DigitaPoS</strong>),
            Manajemen Persediaan Gudang (<strong>DigitaStock</strong>), hingga
            Pembukuan Kas & AI OCR (<strong>DigitaCash</strong>) secara otomatis
            dan real-time.
          </p>

          {/* Hero CTAs */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF9446] hover:from-[#e05e00] hover:to-[#e88339] text-white font-extrabold text-sm transition-all shadow-xl shadow-[#FF6B00]/30 flex items-center justify-center gap-2"
            >
              Mulai Trial Gratis 14 Hari <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              Lihat Demo Interaktif{" "}
              <Layers className="w-4 h-4 text-[#0093E5]" />
            </Link>
          </div>

          {/* Micro-guarantee */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 inline" /> Tanpa
              kartu kredit
            </span>
            <span>&bull;</span>
            <span>Setup instan 2 menit</span>
            <span>&bull;</span>
            <span>Bebas cancel kapan saja</span>
          </div>

          {/* Visual Highlight: Auto-Sync Diagram Banner */}
          <div className="pt-6">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-[#00507C]/5 via-[#0093E5]/10 to-[#FF6B00]/5 border border-[#0093E5]/20 max-w-xl mx-auto">
              <p className="text-xs font-bold text-[#00507C] dark:text-[#0093E5] flex items-center justify-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Cross-Module
                Event Auto-Sync Aktif
              </p>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 flex items-center justify-center gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Kasir Bayar
                </span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Stok Berkurang
                </span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Kas Otomatis Tercatat
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Supported Sectors / Trust Banner */}
      <section className="border-y border-slate-200/80 dark:border-slate-800/80 bg-white/50 dark:bg-slate-900/30 py-10 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto space-y-6">
          <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-400">
            Dipercaya & Dirancang Khusus untuk Berbagai Sektor Bisnis di Seluruh
            Indonesia
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm text-xs font-bold text-slate-700 dark:text-slate-300">
              <UtensilsCrossed className="w-4 h-4 text-[#FF6B00]" /> F&B / Cafe
              / Resto
            </div>
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm text-xs font-bold text-slate-700 dark:text-slate-300">
              <Store className="w-4 h-4 text-[#0093E5]" /> Ritel & Minimarket
            </div>
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm text-xs font-bold text-slate-700 dark:text-slate-300">
              <Shirt className="w-4 h-4 text-purple-500" /> Fashion & Butik
            </div>
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm text-xs font-bold text-slate-700 dark:text-slate-300">
              <Wrench className="w-4 h-4 text-emerald-500" /> Bengkel & Servis
            </div>
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm text-xs font-bold text-slate-700 dark:text-slate-300">
              <Sparkles className="w-4 h-4 text-pink-500" /> Salon & Klinik
            </div>
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm text-xs font-bold text-slate-700 dark:text-slate-300">
              <Building className="w-4 h-4 text-amber-500" /> Manufaktur &
              Pabrik
            </div>
          </div>
        </div>
      </section>

      {/* 4. Modules Showcase Section (#modul) */}
      <section
        id="modul"
        className="py-20 px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto scroll-mt-24"
      >
        <div className="space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-extrabold text-[#0093E5] uppercase tracking-widest">
              Katalog Modul DigitaSuite
            </h2>
            <h3 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Ekosistem Lengkap Sesuai Kebutuhan Bisnis
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm max-w-xl mx-auto">
              Gunakan modul secara mandiri atau kombinasikan untuk automasi
              operasional penuh tanpa rekap manual.
            </p>

            {/* Filter Tabs */}
            <div className="pt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("active")}
                className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "active"
                    ? "bg-[#0093E5] text-white shadow-md shadow-[#0093E5]/25"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
                }`}
              >
                Fase 1: Operational Core (Ready)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("upcoming")}
                className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "upcoming"
                    ? "bg-[#FF6B00] text-white shadow-md shadow-[#FF6B00]/25"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
                }`}
              >
                Fase 2 & 3: Governance & Vertikal Industri
              </button>
            </div>
          </div>

          {/* Active Modules (Fase 1: Operational Core) */}
          {activeTab === "active" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-in fade-in duration-300">
              {/* DigiPoS */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-[#0093E5]/20 p-8 space-y-6 hover:shadow-xl hover:border-[#0093E5]/50 transition-all group flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#0093E5]/10 text-[#0093E5] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xl font-black text-slate-900 dark:text-white">
                      DigitaPoS
                    </h4>
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      LIVE PRODUKSI
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Point of Sale cloud modern dengan kecepatan kilat (&lt;3
                    detik per transaksi) dan keandalan operasional tinggi.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Kasir Kilat (&lt;3 detik per transaksi)
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Multi-payment: QRIS Dinamis &amp; EDC
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Manajemen shift kasir &amp; meja F&amp;B
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Stock Availability Guard (Anti Minus)
                    </li>
                  </ul>
                </div>
                <Link
                  href="/digipos"
                  className="w-full text-center py-2.5 rounded-xl bg-[#0093E5]/10 hover:bg-[#0093E5] text-[#0093E5] hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  Buka Modul DigitaPoS <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {/* DigitaStock */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-[#FF6B00]/20 p-8 space-y-6 hover:shadow-xl hover:border-[#FF6B00]/50 transition-all group flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Warehouse className="w-6 h-6" />
                  </div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xl font-black text-slate-900 dark:text-white">
                      DigitaStock
                    </h4>
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      AUTO-SYNC AKTIF
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Kontrol persediaan barang dan pergudangan terintegrasi
                    otomatis dengan mutasi antar-cabang.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Katalog multi-outlet &amp; Gudang
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Alert stok menipis (Low Stock Guard)
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Purchase Order (PO) &amp; Supplier
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Mutasi Transfer Antar-Cabang Safe Flow
                    </li>
                  </ul>
                </div>
                <Link
                  href="/digistock"
                  className="w-full text-center py-2.5 rounded-xl bg-[#FF6B00]/10 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  Buka Modul DigitaStock <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {/* DigitaCash */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-emerald-500/20 p-8 space-y-6 hover:shadow-xl hover:border-emerald-500/50 transition-all group flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xl font-black text-slate-900 dark:text-white">
                      DigitaCash
                    </h4>
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      AUTO-SYNC AKTIF
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Buku kas &amp; manajemen arus kas otomatis dengan
                    rekonsiliasi kasir dan perbankan secara instan.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Rekonsiliasi Kasir &amp; Bank Otomatis
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      POS Triggers Inflow / PO Triggers Outflow
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Buku Kas Harian &amp; Laporan Laba Rugi
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />{" "}
                      Void/Cancel Order auto-restock &amp; balance
                    </li>
                  </ul>
                </div>
                <Link
                  href="/cashdigi"
                  className="w-full text-center py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  Buka Modul DigitaCash <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          {/* Upcoming Modules (Fase 2 – Department Governance & Fase 3 – Vertical Industry & Scale) */}
          {activeTab === "upcoming" && (
            <div className="space-y-12 animate-in fade-in duration-300">
              {/* FASE 2: DEPARTMENT GOVERNANCE */}
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-black px-3 py-1 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 uppercase tracking-wider">
                      FASE 2
                    </span>
                    <h4 className="text-xl font-black text-slate-900 dark:text-white">
                      Department Governance
                    </h4>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Tata Kelola SDM, Perpajakan, Kepatuhan Izin &amp; Retensi
                    Pelanggan
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* DigiHR */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-blue-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          DigiHR
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          HR &amp; Payroll
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Absensi GPS/Selfie, Payroll TER &amp; BPJS, manajemen
                        shift kerja dan slip gaji otomatis.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />{" "}
                          Absensi GPS &amp; Selfie Real-Time
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />{" "}
                          Payroll Pajak TER &amp; BPJS
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />{" "}
                          Manajemen Shift &amp; Slip Gaji
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* DigiTax */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-emerald-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          DigiTax
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          Pajak Usaha
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        DPP/PPN 12%, e-Faktur DJP &amp; PPh Final untuk
                        kepatuhan administrasi perpajakan usaha.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />{" "}
                          Kalkulasi Otomatis DPP &amp; PPN 12%
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />{" "}
                          Integrasi e-Faktur DJP
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />{" "}
                          Rekapitulasi Pajak PPh Final
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* DigiLegal */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-amber-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                        <Scale className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          DigiLegal
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          Legalitas &amp; Izin
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        License Expiry Guard (NIB OSS/BPOM), monitoring izin
                        legalitas usaha &amp; sertifikasi resmi.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                          License Expiry Guard
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                          Monitoring Izin NIB OSS
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                          Kepatuhan Sertifikasi BPOM &amp; HAKI
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* DigiCRM */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-purple-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center font-bold">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          DigiCRM
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400">
                          Loyalitas &amp; WA
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Official WhatsApp Broadcast &amp; Member Tier, program
                        loyalitas poin &amp; retensi pelanggan.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-purple-500 shrink-0" />{" "}
                          Official WhatsApp Broadcast
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-purple-500 shrink-0" />{" "}
                          Member Tiering &amp; Poin Belanja
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-purple-500 shrink-0" />{" "}
                          Riwayat Belanja &amp; Segmentasi
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* FASE 3: VERTICAL INDUSTRY & SCALE */}
              <div className="space-y-5 pt-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-black px-3 py-1 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 uppercase tracking-wider">
                      FASE 3
                    </span>
                    <h4 className="text-xl font-black text-slate-900 dark:text-white">
                      Vertical Industry &amp; Scale
                    </h4>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Modul Spesialisasi Industri Vertikal, Manufaktur, Layanan
                    &amp; Integrasi Ekosistem
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* DigiPabrik */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-amber-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                        <Factory className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          DigiPabrik
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          Manufaktur &amp; BOM
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Central Kitchen, formula Bill of Materials (BOM) &amp;
                        kalkulasi MRP HPP presisi.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                          Central Kitchen &amp; Display
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                          Formula Bill of Materials (BOM)
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />{" "}
                          Kalkulasi Otomatis MRP &amp; HPP
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* DigiService */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-cyan-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center font-bold">
                        <Wrench className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          DigiService
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                          Servis &amp; Bengkel
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Ticketing pengerjaan reparasi, manajemen stok spareparts
                        &amp; komisi teknisi per SPK.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0" />{" "}
                          Ticketing Surat Perintah Kerja (SPK)
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0" />{" "}
                          Spareparts &amp; Part Replacement
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0" />{" "}
                          Perhitungan Komisi Teknisi
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* DigiClinic */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-rose-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
                        <Stethoscope className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          DigiClinic
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400">
                          Klinik &amp; Apotek
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Rekam Medis SatuSehat Kemenkes, peresepan obat
                        terintegrasi &amp; manajemen apotek.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-rose-500 shrink-0" />{" "}
                          Rekam Medis Elektronik SatuSehat
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-rose-500 shrink-0" />{" "}
                          Resep Obat &amp; Apotek Digital
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-rose-500 shrink-0" />{" "}
                          Antrean Pasien &amp; Jadwal Praktik
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Open API */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:border-indigo-500/40 hover:shadow-lg transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
                        <Code className="w-5 h-5" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-base font-black text-slate-900 dark:text-white">
                          Open API
                        </h5>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                          Developer &amp; Scale
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Developer Marketplace Integration, webhook real-time
                        &amp; ekosistem integrasi pihak ketiga.
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-indigo-500 shrink-0" />{" "}
                          REST API &amp; Webhook Real-Time
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-indigo-500 shrink-0" />{" "}
                          Developer App Marketplace
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-indigo-500 shrink-0" />{" "}
                          Interkoneksi Ekosistem Custom
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Why DigitaSuite / Keunggulan (#keunggulan) */}
      <section
        id="keunggulan"
        className="py-20 px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto scroll-mt-24"
      >
        <div className="space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-extrabold text-[#FF6B00] uppercase tracking-widest">
              Keunggulan Arsitektur
            </h2>
            <h3 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Mengapa Pengusaha Memilih DigitaSuite?
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm max-w-xl mx-auto">
              Dibangun dengan teknologi modern standar enterprise untuk performa
              kasir super cepat dan keamanan data tingkat tinggi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#0093E5]/10 text-[#0093E5] flex items-center justify-center font-bold">
                <Zap className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Interoperabilitas Real-Time
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Tidak ada lagi rekap ulang ganda di akhir hari. Setiap kali
                kasir menyelesaikan struk, inventori stok memotong otomatis dan
                jurnal kas tercatat secara instan.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center font-bold">
                <Server className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Multi-Cabang & Multi-Outlet
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Buka cabang baru semudah beberapa klik. Pantau omzet, sisa stok,
                dan kinerja kasir di semua outlet Anda dari satu layar dashboard
                terpusat.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
                <Lock className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Keamanan Dual-Layer & Cloud Backup
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Dilengkapi enkripsi data berlapis, proteksi OWASP, dan backup
                otomatis di cloud. Data transaksi bisnis Anda 100% aman dan
                selalu terlindungi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Dynamic Pricing Section (#harga) - Live from subscription-plans API */}
      <section
        id="harga"
        className="py-20 bg-slate-100/70 dark:bg-slate-900/40 border-y border-slate-200 dark:border-slate-800/80 px-4 sm:px-8 lg:px-12 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-extrabold text-[#0093E5] uppercase tracking-widest">
              Paket Harga & Lisensi
            </h2>
            <h3 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Investasi Terjangkau untuk Pertumbuhan Bisnis
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm max-w-xl mx-auto">
              Pilih paket bundling yang tepat untuk skala usaha Anda. Seluruh
              data paket disinkronkan langsung dengan lisensi resmi DigitaSuite.
            </p>

            {/* Monthly / Yearly Toggle */}
            <div className="pt-3 inline-flex items-center gap-2 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
              <button
                type="button"
                onClick={() => setBillingPeriod("MONTHLY")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  billingPeriod === "MONTHLY"
                    ? "bg-[#0093E5] text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Tagihan Bulanan
              </button>
              <button
                type="button"
                onClick={() => setBillingPeriod("YEARLY")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  billingPeriod === "YEARLY"
                    ? "bg-[#FF6B00] text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Tagihan Tahunan{" "}
                <span className="bg-white/20 text-[10px] px-1.5 py-0.5 rounded-full font-extrabold">
                  Hemat 2 Bulan
                </span>
              </button>
            </div>
          </div>

          {/* Dynamic Pricing Cards Grid */}
          {isLoadingPlans ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <Loader2 className="w-8 h-8 text-[#0093E5] animate-spin" />
              <p className="text-xs font-semibold text-slate-500">
                Memuat paket lisensi terbaru...
              </p>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${(plans?.length || 0) > 3 ? "4" : "3"} gap-6 lg:gap-8`}
            >
              {(plans || []).map((plan) => {
                const isPro =
                  plan.code === "GROWTH_PRO" ||
                  plan.name.toLowerCase().includes("pro");
                const isFree = plan.isTrial || Number(plan.priceMonthly) === 0;

                const rawPrice =
                  billingPeriod === "MONTHLY"
                    ? Number(plan.priceMonthly)
                    : Number(plan.priceYearly);
                const displayPrice = isFree
                  ? "Rp 0"
                  : `Rp ${rawPrice.toLocaleString("id-ID")}`;

                const priceSubtitle = isFree
                  ? "Trial Penuh 14 Hari"
                  : billingPeriod === "MONTHLY"
                    ? "/ bulan"
                    : "/ tahun";

                return (
                  <div
                    key={plan.id || plan.code}
                    className={`rounded-3xl p-7 flex flex-col justify-between transition-all duration-200 relative ${
                      isPro
                        ? "bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border-2 border-[#FF6B00] shadow-xl lg:-translate-y-2"
                        : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md"
                    }`}
                  >
                    {isPro && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#FF6B00] to-[#FF9446] text-white text-[10px] font-extrabold uppercase px-4 py-1 rounded-full shadow-md tracking-wider">
                        Paling Banyak Dipilih
                      </div>
                    )}

                    <div className="space-y-4">
                      <div className="space-y-1">
                        <span
                          className={`text-[11px] font-extrabold uppercase tracking-wider ${isPro ? "text-[#FF6B00]" : "text-[#0093E5]"}`}
                        >
                          {plan.code.replace(/_/g, " ")}
                        </span>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white">
                          {plan.name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 min-h-[32px] line-clamp-2">
                          {plan.description ||
                            "Paket solusi operasional komprehensif DigitaSuite."}
                        </p>
                      </div>

                      <div className="pt-2 pb-1">
                        <div className="flex items-baseline gap-1">
                          <span
                            className={`text-2xl sm:text-3xl font-black font-mono ${isPro ? "text-[#FF6B00]" : "text-slate-900 dark:text-white"}`}
                          >
                            {displayPrice}
                          </span>
                          <span className="text-xs text-slate-500 font-normal">
                            {priceSubtitle}
                          </span>
                        </div>
                        {!isFree && billingPeriod === "YEARLY" && (
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                            Setara Rp{" "}
                            {Math.round(rawPrice / 12).toLocaleString("id-ID")}{" "}
                            / bulan
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                        <p className="flex items-center gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 ${isPro ? "text-[#FF6B00]" : "text-[#0093E5]"}`}
                          />
                          <span>
                            <strong>
                              {plan.maxOutlets >= 999
                                ? "Unlimited"
                                : plan.maxOutlets}
                            </strong>{" "}
                            Outlet / Cabang
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 ${isPro ? "text-[#FF6B00]" : "text-[#0093E5]"}`}
                          />
                          <span>
                            <strong>
                              {plan.maxEmployees >= 999
                                ? "Unlimited"
                                : plan.maxEmployees}
                            </strong>{" "}
                            Akun Kasir & Staf
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 ${isPro ? "text-[#FF6B00]" : "text-[#0093E5]"}`}
                          />
                          <span>
                            <strong>
                              {plan.maxProducts >= 9999
                                ? "Unlimited"
                                : plan.maxProducts.toLocaleString("id-ID")}
                            </strong>{" "}
                            Master Produk & Menu
                          </span>
                        </p>

                        {/* Included Modules list */}
                        {plan.includedModules &&
                          plan.includedModules.length > 0 && (
                            <div className="pt-2 border-t border-dashed border-slate-100 dark:border-slate-800 space-y-1.5">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Modul Termasuk:
                              </span>
                              {plan.includedModules.map((modKey) => (
                                <p
                                  key={modKey}
                                  className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400"
                                >
                                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                                  <span>{MODULE_NAMES[modKey] || modKey}</span>
                                </p>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>

                    <div className="pt-6">
                      <Link
                        href={`/register?plan=${plan.code}`}
                        className={`w-full text-center py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 ${
                          isPro
                            ? "bg-gradient-to-r from-[#FF6B00] to-[#FF9446] hover:from-[#e05e00] hover:to-[#e88339] text-white shadow-md shadow-[#FF6B00]/30"
                            : isFree
                              ? "border-2 border-emerald-500 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white"
                              : "border border-[#0093E5] text-[#0093E5] hover:bg-[#0093E5] hover:text-white"
                        }`}
                      >
                        {isFree
                          ? "Mulai Gratis 14 Hari"
                          : `Pilih Paket ${plan.name}`}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 7. Roadmap Section (#roadmap) */}
      <section
        id="roadmap"
        className="py-20 px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto scroll-mt-24"
      >
        <div className="space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-extrabold text-[#0093E5] uppercase tracking-widest">
              Rencana Pengembangan
            </h2>
            <h3 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Product Roadmap DigitaSuite
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm max-w-xl mx-auto">
              Komitmen kami untuk terus berinovasi menyediakan modul bisnis
              terlengkap dan tercanggih di Indonesia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-emerald-500/30 space-y-4 shadow-sm">
              <span className="text-[10px] font-extrabold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                FASE 1 - PRODUCTION READY
              </span>
              <h4 className="text-xl font-black text-slate-900 dark:text-white">
                Operational Core
              </h4>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li>
                  &bull; <strong>DigitaPoS:</strong> Kasir Kilat (&lt;3 detik),
                  Multi-payment QRIS &amp; EDC, Shift Kasir, Anti Minus
                </li>
                <li>
                  &bull; <strong>DigitaStock:</strong> Multi-outlet &amp;
                  Gudang, Low Stock Guard, PO &amp; Supplier, Safe Mutasi
                </li>
                <li>
                  &bull; <strong>DigitaCash:</strong> Rekonsiliasi Otomatis, POS
                  Inflow / PO Outflow, Buku Kas, Auto Restock &amp; Balance
                </li>
              </ul>
            </div>

            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-purple-500/30 space-y-4 shadow-sm">
              <span className="text-[10px] font-extrabold px-3 py-1 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                FASE 2 - GOVERNANCE
              </span>
              <h4 className="text-xl font-black text-slate-900 dark:text-white">
                Department Governance
              </h4>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li>
                  &bull; <strong>DigiHR:</strong> Absensi GPS/Selfie, Payroll
                  TER &amp; BPJS
                </li>
                <li>
                  &bull; <strong>DigiTax:</strong> DPP/PPN 12%, e-Faktur DJP
                  &amp; PPh Final
                </li>
                <li>
                  &bull; <strong>DigiLegal:</strong> License Expiry Guard (NIB
                  OSS/BPOM)
                </li>
                <li>
                  &bull; <strong>DigiCRM:</strong> Official WhatsApp Broadcast
                  &amp; Member Tier
                </li>
              </ul>
            </div>

            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-[#FF6B00]/30 space-y-4 shadow-sm">
              <span className="text-[10px] font-extrabold px-3 py-1 rounded-full bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/20">
                FASE 3 - VERTICAL &amp; SCALE
              </span>
              <h4 className="text-xl font-black text-slate-900 dark:text-white">
                Vertical Industry &amp; Scale
              </h4>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li>
                  &bull; <strong>DigiPabrik:</strong> Central Kitchen, BOM &amp;
                  MRP HPP
                </li>
                <li>
                  &bull; <strong>DigiService:</strong> Ticketing, Spareparts
                  &amp; Komisi Teknisi
                </li>
                <li>
                  &bull; <strong>DigiClinic:</strong> Rekam Medis SatuSehat
                  &amp; Apotek
                </li>
                <li>
                  &bull; <strong>Open API:</strong> Developer Marketplace
                  Integration
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ Section (#faq) */}
      <section
        id="faq"
        className="py-20 bg-slate-100/70 dark:bg-slate-900/40 border-y border-slate-200 dark:border-slate-800/80 px-4 sm:px-8 lg:px-12 scroll-mt-24"
      >
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-extrabold text-[#FF6B00] uppercase tracking-widest">
              Tanya Jawab Populer
            </h2>
            <h3 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Pertanyaan yang Sering Diajukan
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm max-w-lg mx-auto">
              Temukan jawaban cepat seputar keandalan, integrasi, dan keamanan
              platform DigitaSuite.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 font-bold text-sm text-slate-900 dark:text-white focus:outline-none"
                  >
                    <span className="flex items-center gap-3">
                      <HelpCircle className="w-4 h-4 text-[#0093E5] shrink-0" />
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                        isOpen ? "rotate-180 text-[#0093E5]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/60 pt-4 animate-in fade-in duration-200">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Final Call to Action */}
      <section className="py-20 px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto">
        <div className="bg-gradient-to-tr from-[#00507C] via-[#003859] to-[#00243B] rounded-3xl p-8 sm:p-14 text-white relative overflow-hidden shadow-2xl space-y-8 text-center">
          <div className="space-y-4 max-w-2xl mx-auto relative z-10">
            <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-white/10 text-white border border-white/20 uppercase tracking-wider">
              Mulai Transformasi Bisnis Anda
            </span>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Siap Meningkatkan Profit & Efisiensi Bisnis Anda?
            </h3>
            <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">
              Bergabunglah dengan ratusan pengusaha cerdas di Indonesia. Coba
              seluruh fitur DigitaSuite gratis selama 14 hari tanpa biaya
              komitmen.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF9446] hover:from-[#e05e00] hover:to-[#e88339] text-white font-extrabold text-sm transition-all shadow-xl shadow-[#FF6B00]/40 flex items-center justify-center gap-2"
            >
              Daftar & Mulai Trial Gratis <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm transition-all"
            >
              Masuk ke Portal DigitaSuite
            </Link>
          </div>
        </div>
      </section>

      {/* 10. Comprehensive Footer (4 Columns) */}
      <footer className="border-t border-slate-200 dark:border-slate-900 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
            {/* Column 1: Brand & Identity (2 Cols) */}
            <div className="lg:col-span-2 space-y-4">
              <Link href="#home" className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#00507C] to-[#0093E5] flex items-center justify-center p-1.5 shadow-md">
                  <Image
                    src="/logo/logo-digisuite.png"
                    alt="DigitaSuite Icon"
                    width={28}
                    height={28}
                    className="w-full h-full object-contain brightness-0 invert"
                  />
                </div>
                <span className="text-xl font-black tracking-tight">
                  <span className="text-[#00507C] dark:text-[#0093E5]">
                    Digita
                  </span>
                  <span className="text-[#FF6B00]">Suite</span>
                </span>
              </Link>
              <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
                DigitaSuite adalah platform operasional dan otomasi bisnis
                terpadu dari{" "}
                <strong>PT DigitaLink Global Integration Innovation</strong>.
                Menghubungkan kasir cloud, kontrol inventori gudang, dan
                pembukuan keuangan cerdas untuk UMKM hingga Enterprise di
                Indonesia.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>{" "}
                  100% Karya Anak Bangsa Indonesia
                </span>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Cloud
                  Security Standard
                </span>
              </div>
            </div>

            {/* Column 2: Modul Bisnis */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                Modul Produk
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <a
                    href="#modul"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    DigitaPoS (Kasir Cloud & WA)
                  </a>
                </li>
                <li>
                  <a
                    href="#modul"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    DigitaStock (Inventori & Gudang)
                  </a>
                </li>
                <li>
                  <a
                    href="#modul"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    DigitaCash (Buku Kas & AI OCR)
                  </a>
                </li>
                <li>
                  <span className="text-slate-400">
                    DigitaCRM (Loyalitas Pelanggan)
                  </span>
                </li>
                <li>
                  <span className="text-slate-400">
                    DigitaTax & DigitaHR (Segera)
                  </span>
                </li>
              </ul>
            </div>

            {/* Column 3: Navigasi & Bisnis */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                Navigasi & Bisnis
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <a
                    href="#keunggulan"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    Fitur Utama & Keunggulan
                  </a>
                </li>
                <li>
                  <a
                    href="#harga"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    Daftar Paket Harga
                  </a>
                </li>
                <li>
                  <a
                    href="#roadmap"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    Roadmap Pengembangan
                  </a>
                </li>
                <li>
                  <a
                    href="#faq"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    Tanya Jawab (FAQ)
                  </a>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    Portal Tenant
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Bantuan & Kontak */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                Bantuan & Kontak
              </h4>
              <ul className="space-y-2.5 text-xs">
                <li className="flex items-center gap-2">
                  <Link
                    href="mailto:support@digitalinkglobal.id"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#0093E5] shrink-0" />
                    <span>support@digitalinkglobal.id</span>
                  </Link>
                </li>
                <li className="flex items-center gap-2">
                  <Link
                    href="https://wa.me/6288975077146"
                    className="hover:text-[#0093E5] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>WhatsApp: +62 889 7507 7146</span>
                  </Link>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Senin - Minggu (24/7 CS)</span>
                </li>
                <li className="flex items-start gap-2 pt-1 text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                  <span>Jakarta, Indonesia</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar: Legal & Copyright */}
          <div className="mt-12 pt-6 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-[11px]">
            <p>
              &copy; 2026 PT DigitaLink Global Integration Innovation. Seluruh
              hak cipta dilindungi undang-undang.
            </p>
            <div className="flex items-center gap-6">
              <a
                href="#"
                className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Kebijakan Privasi
              </a>
              <a
                href="#"
                className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Syarat & Ketentuan
              </a>
              <a
                href="#"
                className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Keamanan Sistem
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
