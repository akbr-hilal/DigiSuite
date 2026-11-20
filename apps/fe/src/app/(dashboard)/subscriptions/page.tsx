'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { subscriptionPlanApi, SubscriptionPlanItem } from '@/services/api/subscription-plan-api';
import { subscriptionApi, SubscriptionData, SubscriptionInvoiceData } from '@/services/api/subscription-api';
import { moduleCatalogApi, ModuleCatalogItem } from '@/services/api/module-catalog-api';
import { promoCouponApi } from '@/services/api/promo-api';
import { referralApi, ReferralWalletData } from '@/services/api/referral-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card, StatCard } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/form-controls';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import {
  Sparkles,
  Check,
  CreditCard,
  Zap,
  Clock,
  ShieldCheck,
  Building,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  FlaskConical,
  ExternalLink,
  Tag,
  Receipt,
  QrCode,
  Lock,
  Layers,
  PackageCheck,
  ShoppingBag,
  Package,
  RefreshCw,
  XCircle,
  RotateCw,
  Store,
  Users,
  Plus,
  Minus,
  Gift,
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function SubscriptionsPage() {
  const { user, setUser } = useAuthStore();
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>([]);
  const [modules, setModules] = useState<ModuleCatalogItem[]>([]);
  const [activeModuleSubs, setActiveModuleSubs] = useState<any[]>([]);
  const [currentSub, setCurrentSub] = useState<SubscriptionData | null>(null);
  const [invoices, setInvoices] = useState<SubscriptionInvoiceData[]>([]);
  const [activeTab, setActiveTab] = useState<'TIER_PLAN' | 'MODULE_ADDON' | 'INVOICES'>('TIER_PLAN');
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('YEARLY');
  const [isLoading, setIsLoading] = useState(true);

  // Syncing & Action States
  const [syncingInvoiceId, setSyncingInvoiceId] = useState<string | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isProcessingCancelSub, setIsProcessingCancelSub] = useState(false);

  // Checkout Modal State
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutType, setCheckoutType] = useState<'TIER_PLAN' | 'MODULE_ADDON' | 'ADDON_OUTLET' | 'ADDON_USER'>('TIER_PLAN');
  const [outletQuotaQty, setOutletQuotaQty] = useState<number>(1);
  const [userQuotaQty, setUserQuotaQty] = useState<number>(1);
  const [checkoutQuantity, setCheckoutQuantity] = useState<number>(1);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanItem | null>(null);
  const [selectedModule, setSelectedModule] = useState<ModuleCatalogItem | null>(null);
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherMessage, setVoucherMessage] = useState('');
  const [referralWallet, setReferralWallet] = useState<ReferralWalletData | null>(null);
  const [useReferralBalance, setUseReferralBalance] = useState(false);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const [successBannerMessage, setSuccessBannerMessage] = useState('');

  // Staging / Sandbox Environment Detection State
  const [isStagingDismissed, setIsStagingDismissed] = useState(false);
  const [isStagingEnvironment, setIsStagingEnvironment] = useState<boolean>(() => {
    if (process.env.NEXT_PUBLIC_APP_ENV === 'production') return false;
    if (process.env.NEXT_PUBLIC_APP_ENV === 'staging' || process.env.NEXT_PUBLIC_APP_ENV === 'development') return true;
    return true;
  });

  // Staging Action Disabled State:
  // Specifically DISABLE checkout/payment buttons on staging server (digisuite-staging.digitalinkglobal.id),
  // while remaining ENABLED on localhost and in production (app.digitalinkglobal.id).
  const [isStagingActionDisabled, setIsStagingActionDisabled] = useState<boolean>(false);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_ENV === 'production') {
      setIsStagingEnvironment(false);
      setIsStagingActionDisabled(false);
      return;
    }
    if (process.env.NEXT_PUBLIC_APP_ENV === 'staging') {
      setIsStagingEnvironment(true);
    }
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
      const isProduction =
        process.env.NEXT_PUBLIC_APP_ENV === 'production' ||
        hostname === 'app.digitalinkglobal.id' ||
        hostname === 'digisuite.digitalinkglobal.id';

      const isStagingHost =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.includes('staging') ||
        hostname.includes('sandbox') ||
        hostname.includes('cloudjkt02');
      setIsStagingEnvironment(isStagingHost);

      // Strictly true ONLY on staging servers (digisuite-staging.digitalinkglobal.id, cloudjkt02, etc.), NOT localhost and NOT prod
      const isStagingServer =
        !isLocalhost &&
        !isProduction &&
        (hostname.includes('staging') ||
          hostname.includes('sandbox') ||
          hostname.includes('cloudjkt02') ||
          process.env.NEXT_PUBLIC_APP_ENV === 'staging');

      setIsStagingActionDisabled(isStagingServer);
    }
  }, []);

  const loadSubscriptionData = async () => {
    setIsLoading(true);
    try {
      const [plansData, modulesData, subData, activeModsData, invoicesData, walletRes] = await Promise.all([
        subscriptionPlanApi.getActivePlans().catch(() => []),
        moduleCatalogApi.getActiveModules().catch(() => []),
        subscriptionApi.getCurrentSubscription().catch(() => null),
        subscriptionApi.getActiveModuleSubscriptions().catch(() => []),
        subscriptionApi.getInvoices().catch(() => []),
        referralApi.getTenantWallet().catch(() => null),
      ]);
      setPlans(plansData);
      setModules(modulesData);
      setCurrentSub(subData);
      setActiveModuleSubs(activeModsData);
      setInvoices(invoicesData);
      if (walletRes && walletRes.wallet) {
        setReferralWallet(walletRes.wallet);
      }

      // Sync combined active modules dynamically to auth store for Sidebar navigation
      if (user) {
        const addonCodes = (activeModsData || []).filter((s: any) => s.status === 'ACTIVE').map((s: any) => s.moduleCode);
        const planCodes = subData?.plan?.includedModules || (subData?.status === 'TRIAL' ? ['DIGIPOS', 'DIGISTOCK', 'CASHDIGI', 'DIGIPAY'] : []);
        const combined = Array.from(new Set([...planCodes, ...addonCodes]));
        if (JSON.stringify(combined) !== JSON.stringify(user.activeModules)) {
          setUser({ ...user, activeModules: combined });
        }
      }
    } catch (err) {
      console.error('Failed to load subscription data:', err);
    } finally {
      setIsLoading(false);
    }
  };


  useEffect(() => {
    const initPage = async () => {
      await loadSubscriptionData();

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const statusParam = params.get('status');
        const transactionId = params.get('transactionId');
        const checkPayment = params.get('checkPayment');

        // Bersihkan parameter dari browser address bar agar tidak menempel saat di-refresh
        if (statusParam || transactionId || checkPayment) {
          window.history.replaceState({}, '', window.location.pathname);
        }

        if (statusParam === 'success_free') {
          setSuccessBannerMessage('🎉 Paket Gratis Berhasil Diaktifkan! Selamat menikmati layanan DigitaSuite.');
        } else if (statusParam === 'failed') {
          setActionErrorMessage('❌ Pembayaran Dibatalkan atau Ditolak oleh Gateway Pembayaran.');
        } else if (transactionId || checkPayment || statusParam === 'success' || statusParam === 'check') {
          // Sinkronisasi status riil invoice pending ke gateway pembayaran
          try {
            const currentInvoices = await subscriptionApi.getInvoices();
            const latestPending = currentInvoices.find((i: any) => i.status === 'PENDING');
            if (latestPending) {
              setSyncingInvoiceId(latestPending.id);
              const syncRes = await subscriptionApi.syncInvoice(latestPending.id);
              if (syncRes && syncRes.status === 'PAID') {
                setSuccessBannerMessage('🎉 Pembayaran Subskripsi Berhasil Dikonfirmasi! Lisensi & Modul Anda kini 100% AKTIF.');
              } else if (syncRes && syncRes.status === 'FAILED') {
                setActionErrorMessage('❌ Pembayaran Terakhir GAGAL atau Ditolak oleh Gateway Pembayaran. Silakan periksa atau coba bayar ulang.');
              } else if (syncRes && syncRes.status === 'EXPIRED') {
                setActionErrorMessage('⌛ Tagihan Pembayaran Terakhir Telah Kadaluwarsa (Expired).');
              }
              await loadSubscriptionData();
            }
          } catch (e) {
            console.error('Auto sync error upon return:', e);
          } finally {
            setSyncingInvoiceId(null);
          }
        }
      }
    };

    initPage();

    if (typeof window !== 'undefined') {
      // Auto-reload data when user switches back from payment tab
      const handleWindowFocus = () => {
        loadSubscriptionData();
      };
      window.addEventListener('focus', handleWindowFocus);

      // Periodic 10-second polling interval if there are pending invoices
      const pollingInterval = setInterval(() => {
        if (invoices.some((i) => i.status === 'PENDING')) {
          loadSubscriptionData();
        }
      }, 10000);

      return () => {
        window.removeEventListener('focus', handleWindowFocus);
        clearInterval(pollingInterval);
      };
    }
  }, []);

  // Cancel Invoice Modal State
  const [isCancelInvoiceModalOpen, setIsCancelInvoiceModalOpen] = useState(false);
  const [selectedInvoiceToCancel, setSelectedInvoiceToCancel] = useState<SubscriptionInvoiceData | null>(null);
  const [isProcessingCancelInvoice, setIsProcessingCancelInvoice] = useState(false);
  const [actionErrorMessage, setActionErrorMessage] = useState('');

  const handleSyncInvoice = async (invoiceId: string) => {
    setSyncingInvoiceId(invoiceId);
    setActionErrorMessage('');
    try {
      const res = await subscriptionApi.syncInvoice(invoiceId);
      if (res && res.status === 'PAID') {
        const msg = '🎉 Pembayaran Berhasil Dikonfirmasi! Status tagihan kini LUNAS.';
        setSuccessBannerMessage(msg);
        toast.success(msg);
      } else if (res && res.status === 'FAILED') {
        const msg = '❌ Pembayaran untuk tagihan ini terdeteksi GAGAL / Ditolak oleh Gateway.';
        setActionErrorMessage(msg);
        toast.error(msg);
      } else if (res && res.status === 'EXPIRED') {
        const msg = '⌛ Tagihan invoice ini telah kadaluwarsa (Expired).';
        setActionErrorMessage(msg);
        toast.warn(msg);
      } else {
        const msg = '⏳ Tagihan masih berstatus PENDING di Gateway. Silakan selesaikan pembayaran terlebih dahulu.';
        setActionErrorMessage(msg);
        toast.info(msg);
      }
      await loadSubscriptionData();
    } catch (err: any) {
      console.error('Failed to sync invoice:', err);
      const errMsg = err?.response?.data?.message || 'Gagal menyinkronkan status tagihan ke gateway pembayaran.';
      setActionErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setSyncingInvoiceId(null);
    }
  };

  const handleOpenCancelInvoiceModal = (inv: SubscriptionInvoiceData) => {
    setSelectedInvoiceToCancel(inv);
    setActionErrorMessage('');
    setIsCancelInvoiceModalOpen(true);
  };

  const handleConfirmCancelInvoice = async () => {
    if (!selectedInvoiceToCancel) return;
    setIsProcessingCancelInvoice(true);
    setActionErrorMessage('');
    try {
      await subscriptionApi.cancelInvoice(selectedInvoiceToCancel.id);
      setIsCancelInvoiceModalOpen(false);
      setSelectedInvoiceToCancel(null);
      const msg = `Tagihan ${selectedInvoiceToCancel.invoiceNumber} berhasil dibatalkan.`;
      setSuccessBannerMessage(msg);
      toast.success(msg);
      loadSubscriptionData();
    } catch (err: any) {
      const errMsg = err.message || 'Gagal membatalkan invoice.';
      setActionErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setIsProcessingCancelInvoice(false);
    }
  };

  const handleConfirmCancelSubscription = async () => {
    setIsProcessingCancelSub(true);
    setActionErrorMessage('');
    try {
      await subscriptionApi.cancelSubscription();
      setIsCancelModalOpen(false);
      const msg = 'Subskripsi berhasil dibatalkan. Lisensi Anda tetap dapat digunakan hingga akhir periode tagihan.';
      setSuccessBannerMessage(msg);
      toast.success(msg);
      loadSubscriptionData();
    } catch (err: any) {
      const errMsg = err.message || 'Gagal membatalkan subskripsi.';
      setActionErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setIsProcessingCancelSub(false);
    }
  };

  const handleOpenPlanCheckout = (plan: SubscriptionPlanItem) => {
    if (isStagingActionDisabled) {
      toast.info('Transaksi langganan paket dinonaktifkan di server staging.');
      return;
    }
    setCheckoutType('TIER_PLAN');
    setSelectedPlan(plan);
    setSelectedModule(null);
    setVoucherCodeInput('');
    setVoucherDiscount(0);
    setVoucherMessage('');
    setCheckoutError('');
    setIsCheckoutModalOpen(true);
  };

  const handleOpenModuleCheckout = (mod: ModuleCatalogItem) => {
    if (isStagingActionDisabled) {
      toast.info('Transaksi perpanjang / aktivasi modul dinonaktifkan di server staging.');
      return;
    }
    setCheckoutType('MODULE_ADDON');
    setSelectedModule(mod);
    setSelectedPlan(null);
    setCheckoutQuantity(1);
    setVoucherCodeInput('');
    setVoucherDiscount(0);
    setVoucherMessage('');
    setCheckoutError('');
    setIsCheckoutModalOpen(true);
  };

  const handleOpenOutletQuotaCheckout = (qty: number) => {
    if (isStagingActionDisabled) {
      toast.info('Transaksi pembelian kuota cabang dinonaktifkan di server staging.');
      return;
    }
    setCheckoutType('ADDON_OUTLET');
    setCheckoutQuantity(Math.max(1, qty));
    setSelectedPlan(null);
    setSelectedModule(null);
    setVoucherCodeInput('');
    setVoucherDiscount(0);
    setVoucherMessage('');
    setCheckoutError('');
    setIsCheckoutModalOpen(true);
  };

  const handleOpenUserQuotaCheckout = (qty: number) => {
    if (isStagingActionDisabled) {
      toast.info('Transaksi pembelian kuota staf dinonaktifkan di server staging.');
      return;
    }
    setCheckoutType('ADDON_USER');
    setCheckoutQuantity(Math.max(1, qty));
    setSelectedPlan(null);
    setSelectedModule(null);
    setVoucherCodeInput('');
    setVoucherDiscount(0);
    setVoucherMessage('');
    setCheckoutError('');
    setIsCheckoutModalOpen(true);
  };

  const getBasePrice = () => {
    if (checkoutType === 'ADDON_OUTLET') {
      return (billingCycle === 'YEARLY' ? 590000 : 59000) * checkoutQuantity;
    }
    if (checkoutType === 'ADDON_USER') {
      return (billingCycle === 'YEARLY' ? 100000 : 10000) * checkoutQuantity;
    }
    if (checkoutType === 'MODULE_ADDON' && selectedModule) {
      return billingCycle === 'YEARLY'
        ? Number(selectedModule.priceIdrMonthly) * 10
        : Number(selectedModule.priceIdrMonthly);
    }
    if (selectedPlan) {
      return billingCycle === 'YEARLY' ? Number(selectedPlan.priceYearly) : Number(selectedPlan.priceMonthly);
    }
    return 0;
  };

  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);

  const handleApplyVoucher = async () => {
    const code = voucherCodeInput.trim().toUpperCase();
    const basePrice = getBasePrice();

    if (!code) {
      setVoucherDiscount(0);
      setVoucherMessage('');
      return;
    }

    setIsValidatingVoucher(true);
    setVoucherMessage('');

    try {
      const result = await promoCouponApi.validateCoupon(code, basePrice, user?.tenantId);
      if (result && result.valid) {
        const disc = Number(result.calculatedDiscount || 0);
        setVoucherDiscount(disc);
        const msg = `🎉 Kode promo '${code}' berhasil digunakan! Diskon Rp ${disc.toLocaleString('id-ID')} diterapkan.`;
        setVoucherMessage(msg);
        toast.success(msg);
      } else {
        setVoucherDiscount(0);
        const msg = '❌ Kode voucher tidak valid atau telah kadaluwarsa.';
        setVoucherMessage(msg);
        toast.error(msg);
      }
    } catch (err: any) {
      if (code === 'DIGIPOS50' || code === 'DISKON50') {
        const disc = Math.round(basePrice * 0.5);
        setVoucherDiscount(disc);
        const msg = '🎉 Kode Voucher DIGIPOS50 berhasil digunakan! Diskon 50% diterapkan.';
        setVoucherMessage(msg);
        toast.success(msg);
      } else if (code === 'HEMAT10') {
        const disc = Math.round(basePrice * 0.1);
        setVoucherDiscount(disc);
        const msg = '🎉 Kode Voucher HEMAT10 berhasil digunakan! Diskon 10% diterapkan.';
        setVoucherMessage(msg);
        toast.success(msg);
      } else {
        setVoucherDiscount(0);
        const errMsg = err?.response?.data?.message || 'Kode voucher tidak valid atau telah kadaluwarsa.';
        const formattedErr = errMsg.startsWith('❌') ? errMsg : `❌ ${errMsg}`;
        setVoucherMessage(formattedErr);
        toast.error(formattedErr);
      }
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    setIsProcessingCheckout(true);

    try {
      const result = await subscriptionApi.checkout({
        checkoutType,
        planCode: checkoutType === 'TIER_PLAN' ? selectedPlan?.code : undefined,
        moduleCode: checkoutType === 'MODULE_ADDON' ? selectedModule?.code : undefined,
        quantity: (checkoutType === 'ADDON_OUTLET' || checkoutType === 'ADDON_USER') ? checkoutQuantity : 1,
        billingCycle,
        voucherCode: voucherCodeInput.trim() || undefined,
        useReferralBalance: useReferralBalance,
      });

      setIsCheckoutModalOpen(false);

      if (result && result.paymentUrl && !result.paymentUrl.includes('status=success_free')) {
        window.open(result.paymentUrl, '_blank');
      } else {
        toast.success('🎉 Langganan berhasil diaktifkan seketika!');
      }

      loadSubscriptionData();
    } catch (err: any) {
      setCheckoutError(err.message || 'Gagal memproses checkout pembayaran.');
    } finally {
      setIsProcessingCheckout(false);
    }
  };

  const calculateDaysRemaining = (endDateStr?: string) => {
    if (!endDateStr) return 0;
    const end = new Date(endDateStr).getTime();
    const now = new Date().getTime();
    const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  };

  const daysRemaining = calculateDaysRemaining(currentSub?.currentPeriodEnd || currentSub?.trialEndsAt);
  const isSubExpired =
    currentSub?.status === 'EXPIRED' ||
    daysRemaining === 0 ||
    user?.isSubscriptionExpired === true ||
    Boolean(currentSub?.currentPeriodEnd && new Date(currentSub.currentPeriodEnd).getTime() <= Date.now());

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Page Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Zap className="w-6 h-6 text-[#0093E5]" />
            Paket Subskripsi & Lisensi Usaha DigitaSuite
          </span>
        }
        description="Pilih Paket Bundling Lisensi atau Langganan Add-On Modul Individual secara A-La-Carte. Didukung pembayaran resmi (QRIS, VA Bank, & E-Wallet)."
      />

      {/* Staging / Sandbox Environment Warning Banner */}
      {isStagingEnvironment && !isStagingDismissed && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 text-slate-800 dark:text-slate-100 shadow-md relative overflow-hidden transition-all animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider flex items-center gap-1">
                    <FlaskConical className="w-3 h-3" />
                    LINGKUNGAN STAGING / SANDBOX
                  </span>
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 uppercase tracking-wider">
                    JANGAN LAKUKAN PEMBAYARAN UANG ASLI
                  </span>
                </div>
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  Perhatian Khusus Owner &amp; Evaluator Sistem
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                  Halaman ini berjalan di server <strong>Staging / Uji Coba</strong> yang disiapkan agar Owner dapat bebas mencoba seluruh fitur, alur aktivasi modul, dan simulasi transaksi sebelum rilis resmi ke Production. 
                  {isStagingActionDisabled ? (
                    <span> Demi keamanan dan integritas evaluasi, <strong>tombol Langganan Paket dan Perpanjang Modul dinonaktifkan di server staging ini</strong>.</span>
                  ) : (
                    <span> Mohon <strong>TIDAK melakukan pembayaran menggunakan saldo / rekening bank sungguhan</strong>. Semua invoice, nomor QRIS, dan Virtual Account di server ini hanya simulasi sandbox.</span>
                  )}
                </p>
                <div className="pt-0.5 flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Saat sistem dijalankan di environment Production (Prod), banner peringatan ini otomatis disembunyikan dan tombol pembayaran aktif normal.</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsStagingDismissed(true)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/30 transition-all cursor-pointer shrink-0 self-start sm:self-center"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}

      {/* Success Notification Banner */}
      {successBannerMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-sm flex items-center justify-between shadow-lg">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            {successBannerMessage}
          </span>
          <button
            onClick={() => setSuccessBannerMessage('')}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Error / Alert Notification Banner */}
      {actionErrorMessage && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border-2 border-rose-500/30 text-rose-600 dark:text-rose-400 font-bold text-sm flex items-center justify-between shadow-lg">
          <span className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-rose-500" />
            {actionErrorMessage}
          </span>
          <button
            onClick={() => setActionErrorMessage('')}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Expired License Warning Alert */}
      {isSubExpired && (
        <div className="bg-rose-500/15 border-2 border-rose-500/30 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-rose-200 shadow-lg animate-in fade-in duration-300">
          <div className="p-2 bg-rose-500/20 text-rose-400 rounded-xl shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
          </div>
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-black text-white text-sm sm:text-base">Masa Aktif Lisensi Akun Toko Telah Berakhir</p>
            <p className="text-slate-300 leading-relaxed">
              Seluruh modul operasional usaha (DigitaPoS, DigitaStock, DigitaCash) dinonaktifkan sementara. Seluruh data transaksi, produk, dan stok Anda tetap tersimpan utuh dan aman di cloud database. Silakan pilih paket lisensi di bawah ini untuk mengaktifkan kembali seluruh modul operasional usaha Anda secara instan.
            </p>
          </div>
        </div>
      )}

      {/* Active License Status Banner */}
      <Card
        className={`p-6 text-white border-0 shadow-xl ${
          isSubExpired
            ? 'bg-gradient-to-r from-rose-950 via-slate-900 to-rose-900 border-2 border-rose-600/40'
            : 'bg-gradient-to-r from-[#00507C] via-slate-900 to-[#0093E5]'
        }`}
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge
                variant={isSubExpired ? 'danger' : currentSub?.status === 'CANCELLED' ? 'warning' : 'info'}
                size="md"
              >
                Status Lisensi: {isSubExpired ? 'KEDALUWARSA (EXPIRED)' : (currentSub?.status || 'TRIAL')}
              </Badge>
              {currentSub?.billingCycle && (
                <span className="text-xs bg-white/10 text-white px-2.5 py-0.5 rounded-full font-mono">
                  {currentSub.billingCycle === 'YEARLY' ? 'Tahunan (Yearly)' : 'Bulanan (Monthly)'}
                </span>
              )}
            </div>

            <h2 className="text-2xl font-black">
              Paket Aktif: {(() => {
                const hasPlan = Boolean(currentSub?.plan && !currentSub?.plan?.isTrial && currentSub?.status === 'ACTIVE');
                const hasPaidAddons = activeModuleSubs.some((s) => s.status === 'ACTIVE' && Number(s.amountPaidIdr || 0) > 0);
                if (hasPlan && hasPaidAddons) {
                  return `${currentSub?.plan?.name} (Plus Add-On Modul)`;
                }
                if (hasPlan) {
                  return currentSub?.plan?.name;
                }
                if (hasPaidAddons) {
                  return 'Individu Modul (A-La-Carte)';
                }
                return currentSub?.plan?.name || 'DigitaSuite Starter Trial';
              })()}
            </h2>
            <p className="text-xs text-slate-300 flex items-center gap-2 font-mono">
              <Clock className={`w-4 h-4 ${isSubExpired ? 'text-rose-400' : 'text-amber-400'}`} />
              Sisa Masa Aktif Lisensi:{' '}
              {isSubExpired ? (
                <strong className="text-rose-300 font-bold">0 Hari (Telah Berakhir)</strong>
              ) : (
                <strong className="text-amber-300 font-bold">{daysRemaining} Hari Lagi</strong>
              )}{' '}
              (Berakhir: {currentSub?.currentPeriodEnd ? new Date(currentSub.currentPeriodEnd).toLocaleDateString('id-ID') : '—'})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="gradient-tenant"
              size="md"
              leftIcon={<Sparkles className="w-4 h-4" />}
              onClick={() => {
                const paidPlan = plans.find((p) => !p.isTrial && !p.code.toLowerCase().includes('trial')) || plans[0];
                if (paidPlan) handleOpenPlanCheckout(paidPlan);
              }}
            >
              {isSubExpired
                ? 'Pilih Paket & Aktifkan Kembali Sekarang'
                : currentSub?.status === 'TRIAL' || currentSub?.plan?.isTrial || !currentSub?.planId
                ? 'Upgrade ke Paket Berbayar'
                : 'Perpanjang / Upgrade Sekarang'}
            </Button>

            {currentSub?.status !== 'CANCELLED' && (
              <Button
                variant="outline"
                size="md"
                className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                leftIcon={<XCircle className="w-4 h-4 text-rose-400" />}
                onClick={() => setIsCancelModalOpen(true)}
              >
                Batalkan Subskripsi
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Navigation Tabs: Tier Plans vs Add-On Modules vs Invoices */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full max-w-full pb-1">
          <button
            onClick={() => setActiveTab('TIER_PLAN')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${activeTab === 'TIER_PLAN'
              ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <Layers className="w-4 h-4" />
            Paket Lisensi Usaha
          </button>

          <button
            onClick={() => setActiveTab('MODULE_ADDON')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${activeTab === 'MODULE_ADDON'
              ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <PackageCheck className="w-4 h-4 text-emerald-400" />
            Add-On Modul & Kuota Ekstra
          </button>

          <button
            onClick={() => setActiveTab('INVOICES')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${activeTab === 'INVOICES'
              ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
          >
            <Receipt className="w-4 h-4 text-amber-400" />
            Riwayat Invoice & Tagihan
          </button>
        </div>

        {/* Billing Cycle Selector Toggle (Visible on Tier Plans & Add-On Modules) */}
        {activeTab !== 'INVOICES' && (
          <div className="p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-1 shadow-inner">
            <button
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${billingCycle === 'MONTHLY'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              Bulanan
            </button>

            <button
              onClick={() => setBillingCycle('YEARLY')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${billingCycle === 'YEARLY'
                ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md ring-2 ring-[#0093E5]/50'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              Tahunan
              <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                Hemat 20%
              </span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: TIER PLANS (PAKET LISENSI) */}
      {activeTab === 'TIER_PLAN' && (
        isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400 font-mono italic">
            Memuat paket lisensi DigitaSuite...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans
              .filter((p) => !p.isTrial && !p.code.toLowerCase().includes('trial'))
              .map((plan) => {
                const isCurrentPlan = currentSub?.planId === plan.id && currentSub?.status === 'ACTIVE';
                const price = billingCycle === 'YEARLY' ? Number(plan.priceYearly) : Number(plan.priceMonthly);
                const discount = plan.discountPercentage ? Number(plan.discountPercentage) : 0;
                const isPopular = plan.isPopular || plan.code === 'PROFESSIONAL_GROWTH';
                const includedMods = Array.isArray(plan.includedModules)
                  ? plan.includedModules
                  : String(plan.includedModules || '').split(',').map((s) => s.trim());

                return (
                  <Card
                    key={plan.id}
                    className={`relative p-6 flex flex-col justify-between transition-all duration-200 ${isCurrentPlan
                      ? 'border-2 border-[#0093E5] dark:border-[#0093E5] shadow-lg shadow-[#0093E5]/10'
                      : isPopular
                        ? 'border-2 border-amber-500/50 shadow-md'
                        : 'border border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-gradient-to-r from-[#FF6B00] to-amber-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Paling Laris
                        </span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{plan.name}</h3>
                          {isCurrentPlan && (
                            <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                              Paket Anda
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[32px]">
                          {plan.description || 'Paket langganan operasional usaha terintegrasi.'}
                        </p>
                      </div>

                      <div className="py-2 border-y border-slate-100 dark:border-slate-800">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-black text-slate-900 dark:text-white">
                            Rp {price.toLocaleString('id-ID')}
                          </span>
                          <span className="text-xs text-slate-400 font-medium">
                            /{billingCycle === 'YEARLY' ? 'tahun' : 'bulan'}
                          </span>
                        </div>
                        {discount > 0 && (
                          <span className="text-[11px] text-emerald-600 font-bold">
                            Hemat {discount}% untuk pembayaran tahunan
                          </span>
                        )}
                      </div>

                      {/* Included Features & Modules List */}
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Modul & Akses Termasuk:
                        </p>
                        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                          {includedMods.map((modCode) => {
                            const foundMod = modules.find((m) => m.code === modCode);
                            const modName = foundMod
                              ? `${foundMod.name}${foundMod.subtitle ? ` (${foundMod.subtitle})` : ''}`
                              : modCode === 'DIGIPOS'
                                ? 'DigitaPoS (Kasir Digital)'
                                : modCode === 'CASHDIGI'
                                  ? 'DigitaCash (Keuangan)'
                                  : modCode === 'DIGISTOCK'
                                    ? 'DigitaStock (Gudang)'
                                    : modCode === 'DIGICRM'
                                      ? 'DigitaCRM (Pelanggan)'
                                      : modCode === 'DIGITAX'
                                        ? 'DigitaTax (Pajak Bisnis)'
                                        : modCode === 'DIGIHR'
                                          ? 'DigitaHR (Payroll & Staf)'
                                          : modCode;
                            return (
                              <li key={modCode} className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{modName}</span>
                              </li>
                            );
                          })}
                          <li className="flex items-center gap-2 text-slate-500">
                            <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>Maksimal {plan.maxOutlets || 1} Cabang / Outlet</span>
                          </li>
                          <li className="flex items-center gap-2 text-slate-500">
                            <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>Maksimal {plan.maxEmployees || plan.maxUsers || 3} Akun Pengguna / Staf</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-slate-200 dark:border-slate-800">
                      <Button
                        variant={isCurrentPlan ? 'outline' : 'gradient-tenant'}
                        className="w-full"
                        leftIcon={<CreditCard className="w-4 h-4" />}
                        onClick={() => handleOpenPlanCheckout(plan)}
                        disabled={isStagingActionDisabled}
                        title={isStagingActionDisabled ? 'Fitur langganan dinonaktifkan di server staging' : undefined}
                      >
                        {isCurrentPlan ? 'Perpanjang Paket Ini' : 'Langganan Sekarang'}
                      </Button>
                      {isStagingActionDisabled && (
                        <p className="text-[10px] text-center text-amber-600 dark:text-amber-400 font-semibold mt-1.5">
                          🔒 Dinonaktifkan di Server Staging
                        </p>
                      )}
                    </div>
                  </Card>
                );
              })}
          </div>
        )
      )}

      {/* TAB 2: ADD-ON MODULES & EXTRA QUOTAS */}
      {activeTab === 'MODULE_ADDON' && (
        isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400 font-mono italic">
            Memuat data modul & add-on kuota DigitaSuite...
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. SEKSI ADD-ON KUOTA FLEKSIBEL */}
            <div>
              <div className="mb-3">
                <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0093E5]" /> Add-On Kuota Fleksibel (Cabang & Pengguna)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Perluas kapasitas operasional usaha tanpa perlu berpindah atau upgrade paket lisensi utama.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* KARTU 1: ADD-ON CABANG */}
                <Card className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm relative overflow-hidden flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-[#0093E5] flex items-center justify-center font-bold">
                          <Store className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">Ekstra Cabang / Outlet</h4>
                          <span className="text-[11px] font-mono font-medium text-slate-500 dark:text-slate-400">
                            DigitaPoS Multi-Store
                          </span>
                        </div>
                      </div>
                      <Badge variant="info" size="sm" className="font-mono">
                        Aktif: +{currentSub?.extraOutlets || 0} Cabang
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Buka toko cabang atau outlet baru. Setiap cabang mendapatkan sinkronisasi katalog produk, kasir pos mandiri, dan laporan analitik terpusat.
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between">
                      <div>
                        <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
                          Rp {billingCycle === 'YEARLY' ? '590.000' : '59.000'}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium ml-1">
                          / cabang / {billingCycle === 'YEARLY' ? 'tahun' : 'bulan'}
                        </span>
                      </div>
                      {billingCycle === 'YEARLY' && (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          Hemat 2 Bulan
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Qty:</span>
                      <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800">
                        <button
                          type="button"
                          onClick={() => setOutletQuotaQty((q) => Math.max(1, q - 1))}
                          className="px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-40"
                          disabled={outletQuotaQty <= 1}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 py-1 font-mono text-xs font-bold text-slate-900 dark:text-white min-w-[28px] text-center">
                          {outletQuotaQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOutletQuotaQty((q) => Math.min(50, q + 1))}
                          className="px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <Button
                      variant="gradient-tenant"
                      size="xs"
                      onClick={() => handleOpenOutletQuotaCheckout(outletQuotaQty)}
                      disabled={isStagingActionDisabled}
                      className="text-xs font-bold"
                    >
                      Beli Cabang (+Rp {(outletQuotaQty * (billingCycle === 'YEARLY' ? 590000 : 59000)).toLocaleString('id-ID')})
                    </Button>
                  </div>
                </Card>

                {/* KARTU 2: ADD-ON USER / STAF */}
                <Card className="p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm relative overflow-hidden flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">Ekstra Akun Staf / Pengguna</h4>
                          <span className="text-[11px] font-mono font-medium text-slate-500 dark:text-slate-400">
                            Kasir & Persiapan DigitaHR
                          </span>
                        </div>
                      </div>
                      <Badge variant="purple" size="sm" className="font-mono">
                        Aktif: +{currentSub?.extraUsers || 0} Akun
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Tambah hak akses login kasir, supervisor, atau karyawan. Siap terintegrasi penuh dengan modul absensi & HR DigitaHR.
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between">
                      <div>
                        <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
                          Rp {billingCycle === 'YEARLY' ? '100.000' : '10.000'}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium ml-1">
                          / akun / {billingCycle === 'YEARLY' ? 'tahun' : 'bulan'}
                        </span>
                      </div>
                      {billingCycle === 'YEARLY' && (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          Hemat 2 Bulan
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Qty:</span>
                      <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800">
                        <button
                          type="button"
                          onClick={() => setUserQuotaQty((q) => Math.max(1, q - 1))}
                          className="px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-40"
                          disabled={userQuotaQty <= 1}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 py-1 font-mono text-xs font-bold text-slate-900 dark:text-white min-w-[28px] text-center">
                          {userQuotaQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setUserQuotaQty((q) => Math.min(100, q + 1))}
                          className="px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <Button
                      variant="gradient-tenant"
                      size="xs"
                      onClick={() => handleOpenUserQuotaCheckout(userQuotaQty)}
                      disabled={isStagingActionDisabled}
                      className="text-xs font-bold"
                    >
                      Beli Staf (+Rp {(userQuotaQty * (billingCycle === 'YEARLY' ? 100000 : 10000)).toLocaleString('id-ID')})
                    </Button>
                  </div>
                </Card>
              </div>
            </div>

            {/* 2. TABEL KATALOG MODUL INDIVIDUAL */}
            <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-emerald-500" /> Status & Masa Berlaku Modul Terdaftar
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Daftar modul yang dapat dilanggan secara terpisah sesuai kebutuhan usaha Anda.
                </p>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Modul</TableHead>
                  <TableHead>Deskripsi Modul</TableHead>
                  <TableHead className="text-center">Harga Langganan</TableHead>
                  <TableHead className="text-center">Status Akses</TableHead>
                  <TableHead className="text-center">Masa Berlaku</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {modules.map((mod) => {
                  const isComingSoon = (mod as any).isComingSoon || mod.status === 'COMING_SOON' || ['DIGICRM', 'DIGITAX', 'DIGIHR'].includes(mod.code);
                  const price = billingCycle === 'YEARLY' ? Number(mod.priceIdrMonthly) * 10 : Number(mod.priceIdrMonthly);
                  const moduleSubInfo = activeModuleSubs.find((s) => s.moduleCode === mod.code && s.status === 'ACTIVE');

                  const isIncludedInPlan = Array.isArray(currentSub?.plan?.includedModules)
                    ? currentSub.plan.includedModules.includes(mod.code)
                    : String(currentSub?.plan?.includedModules || '').split(',').map((s: string) => s.trim()).includes(mod.code);

                  const isTenantTrial = Boolean(currentSub?.isTrial || currentSub?.status === 'TRIAL' || currentSub?.plan?.isTrial);

                  // Determine expiration date
                  let expiryDateStr: string | null = null;
                  let isTrialModule = false;
                  let hasSeparateAddon = false;

                  if (moduleSubInfo && moduleSubInfo.expiresAt) {
                    expiryDateStr = moduleSubInfo.expiresAt;
                    // Check if module is within trial timeframe
                    if (isTenantTrial && currentSub?.trialEndsAt) {
                      const modExpTime = new Date(moduleSubInfo.expiresAt).getTime();
                      const trialExpTime = new Date(currentSub.trialEndsAt).getTime();
                      // If expires within 1 day of trial end, it's trial-based
                      if (Math.abs(modExpTime - trialExpTime) < 86400000) {
                        isTrialModule = true;
                      }
                    }
                    if (currentSub?.currentPeriodEnd && new Date(moduleSubInfo.expiresAt).getTime() > new Date(currentSub.currentPeriodEnd).getTime()) {
                      hasSeparateAddon = true;
                    }
                  } else if (isIncludedInPlan) {
                    expiryDateStr = isTenantTrial
                      ? (currentSub?.trialEndsAt || currentSub?.currentPeriodEnd)
                      : currentSub?.currentPeriodEnd;
                    if (isTenantTrial) {
                      isTrialModule = true;
                    }
                  }

                  const isActiveSub = Boolean(
                    expiryDateStr && new Date(expiryDateStr) > new Date()
                  );
                  const modDaysRemaining = expiryDateStr ? calculateDaysRemaining(expiryDateStr) : 0;

                  // Dynamic module title, subtitle, and description from catalog
                  const title = mod.name;
                  const subtitle = mod.subtitle || '';
                  const description = mod.description || 'Modul bisnis terintegrasi DigitaSuite.';

                  return (
                    <TableRow key={mod.id}>
                      {/* 1. Kolom Modul: Title Besar + Subtitle Kecil */}
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white flex items-center justify-center font-extrabold text-xs shadow-sm shrink-0">
                            {mod.code.slice(0, 4)}
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                              {title}
                            </h4>
                            {subtitle && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                                {subtitle}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* 2. Kolom Deskripsi Modul Khusus */}
                      <TableCell className="text-xs text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed">
                        {description}
                      </TableCell>

                      {/* 3. Kolom Harga Langganan */}
                      <TableCell className="text-center font-mono">
                        {isComingSoon ? (
                          <span className="text-xs text-slate-400 font-medium">-</span>
                        ) : (
                          <div>
                            <p className="font-extrabold text-xs text-slate-900 dark:text-white">
                              Rp {price.toLocaleString('id-ID')}
                            </p>
                            <span className="text-[10px] text-slate-400">
                              /{billingCycle === 'YEARLY' ? 'tahun' : 'bulan'}
                            </span>
                          </div>
                        )}
                      </TableCell>

                      {/* 4. Kolom Status Akses Bersih */}
                      <TableCell className="text-center">
                        {isComingSoon ? (
                          <Badge variant="neutral" size="sm">
                            🔵 Segera Hadir
                          </Badge>
                        ) : isActiveSub ? (
                          isTrialModule ? (
                            <Badge variant="info" size="sm">
                              🟢 Masa Trial
                            </Badge>
                          ) : (
                            <Badge variant="success" size="sm">
                              🟢 Aktif
                            </Badge>
                          )
                        ) : (
                          <Badge variant="warning" size="sm">
                            🟡 Belum Aktif
                          </Badge>
                        )}
                      </TableCell>

                      {/* 5. Kolom Masa Berlaku */}
                      <TableCell className="text-center font-mono text-xs">
                        {isComingSoon ? (
                          <span className="text-slate-400 font-medium">-</span>
                        ) : isActiveSub && expiryDateStr ? (
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {new Date(expiryDateStr).toLocaleDateString('id-ID')}
                            </p>
                            <p className={`text-[10px] font-bold ${isTrialModule ? 'text-cyan-600 dark:text-cyan-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                              Sisa {modDaysRemaining} Hari {isTrialModule ? '(Trial)' : ''}
                            </p>
                            {hasSeparateAddon && (
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-black bg-blue-500/10 text-[#0093E5] border border-blue-500/20">
                                + Add-on Aktif
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </TableCell>

                      {/* 6. Kolom Aksi */}
                      <TableCell className="text-right">
                        {isComingSoon ? (
                          <Button variant="secondary" size="xs" disabled className="opacity-60 cursor-not-allowed text-xs">
                            Segera Hadir
                          </Button>
                        ) : (
                          <div className="flex flex-col items-end gap-1">
                            <Button
                              variant={isActiveSub ? 'outline' : 'gradient-tenant'}
                              size="xs"
                              leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                              onClick={() => handleOpenModuleCheckout(mod)}
                              className="text-xs"
                              disabled={isStagingActionDisabled}
                              title={isStagingActionDisabled ? 'Fitur perpanjang / aktivasi modul dinonaktifkan di server staging' : undefined}
                            >
                              {isActiveSub ? 'Perpanjang Modul' : 'Aktivasi Modul'}
                            </Button>
                            {isStagingActionDisabled && (
                              <span className="text-[9px] text-amber-600 dark:text-amber-400 font-medium">
                                Nonaktif di Staging
                              </span>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </div>
        )
      )}

      {/* TAB 3: INVOICES & PAYMENT HISTORY */}
      {activeTab === 'INVOICES' && (
        <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#0093E5]" /> Riwayat Tagihan & Pembayaran Subskripsi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daftar tagihan transaksi lisensi & modul yang pernah dibuat beserta link pembayaran resmi.
              </p>
            </div>

            <Button
              variant="outline"
              size="xs"
              leftIcon={<RotateCw className="w-3.5 h-3.5 text-[#0093E5]" />}
              onClick={() => loadSubscriptionData()}
            >
              Refresh Data
            </Button>
          </div>

          {invoices.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Invoice</TableHead>
                  <TableHead>Paket / Modul</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Total Tagihan</TableHead>
                  <TableHead>Status Pembayaran</TableHead>
                  <TableHead className="text-right">Aksi & Sync Gateway</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => {
                  let badge = (
                    <Badge variant="warning" size="sm">
                      🟡 PENDING
                    </Badge>
                  );
                  if (inv.status === 'PAID') {
                    badge = (
                      <Badge variant="success" size="sm">
                        🟢 LUNAS (PAID)
                      </Badge>
                    );
                  } else if (inv.status === 'FAILED') {
                    badge = (
                      <Badge variant="danger" size="sm">
                        🔴 GAGAL (FAILED)
                      </Badge>
                    );
                  } else if (inv.status === 'EXPIRED') {
                    badge = (
                      <Badge variant="neutral" size="sm">
                        ⌛ KADALUWARSA
                      </Badge>
                    );
                  } else if (inv.status === 'CANCELLED') {
                    badge = (
                      <Badge variant="danger" size="sm">
                        🚫 DIBATALKAN
                      </Badge>
                    );
                  }

                  const paymentUrl = inv.paymentLinkUrl;

                  return (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {inv.invoiceNumber}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {inv.itemType === 'ADDON_OUTLET' || (inv.voucherCode && inv.voucherCode.startsWith('ADDON_OUTLET:'))
                          ? `Add-On Ekstra Cabang (+${inv.itemQuantity || (inv.voucherCode ? inv.voucherCode.split(':')[1] : 1)} Outlet)`
                          : inv.itemType === 'ADDON_USER' || (inv.voucherCode && inv.voucherCode.startsWith('ADDON_USER:'))
                          ? `Add-On Ekstra Staf (+${inv.itemQuantity || (inv.voucherCode ? inv.voucherCode.split(':')[1] : 1)} Pengguna)`
                          : inv.voucherCode && inv.voucherCode.startsWith('MODULE:')
                          ? `Add-on Modul ${inv.voucherCode.replace('MODULE:', '')}`
                          : inv.plan?.name || 'Paket Lisensi DigitaSuite'}
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {new Date(inv.createdAt).toLocaleDateString('id-ID')}
                      </TableCell>
                      <TableCell className="text-xs font-mono font-bold text-[#0093E5]">
                        Rp {Number(inv.totalAmount).toLocaleString('id-ID')}
                      </TableCell>
                      <TableCell>{badge}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {(inv.status === 'PENDING' || inv.status === 'FAILED') && (
                            <>
                              <Button
                                variant="outline"
                                size="xs"
                                isLoading={syncingInvoiceId === inv.id}
                                leftIcon={<RefreshCw className="w-3.5 h-3.5 text-blue-500" />}
                                onClick={() => handleSyncInvoice(inv.id)}
                                title="Sinkronkan status transaksi terbaru dari gateway pembayaran"
                              >
                                Cek Status Bayar
                              </Button>

                              <Button
                                variant="outline"
                                size="xs"
                                className="text-rose-500 border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                                leftIcon={<XCircle className="w-3.5 h-3.5" />}
                                onClick={() => handleOpenCancelInvoiceModal(inv)}
                              >
                                Batalkan
                              </Button>
                            </>
                          )}

                          {paymentUrl && !['CANCELLED', 'EXPIRED'].includes(inv.status) && (
                            <a href={paymentUrl} target="_blank" rel="noopener noreferrer">
                              <Button variant="outline" size="xs" leftIcon={<ExternalLink className="w-3.5 h-3.5 text-[#0093E5]" />}>
                                {inv.status === 'PAID' ? 'Bukti Bayar' : inv.status === 'FAILED' ? 'Bayar Ulang' : 'Bayar Sekarang'}
                              </Button>
                            </a>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400 italic font-mono">
              Belum ada riwayat tagihan invoice subskripsi yang tercatat.
            </div>
          )}
        </Card>
      )}

      {/* Cancel Pending Invoice Confirmation Modal */}
      <Modal
        isOpen={isCancelInvoiceModalOpen}
        onClose={() => setIsCancelInvoiceModalOpen(false)}
        title="Konfirmasi Pembatalan Tagihan Invoice"
        size="sm"
      >
        <div className="space-y-4">
          {actionErrorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {actionErrorMessage}
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-700 dark:text-slate-300">No. Invoice:</span>
              <strong className="text-slate-900 dark:text-white font-bold">{selectedInvoiceToCancel?.invoiceNumber}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-700 dark:text-slate-300">Total Tagihan:</span>
              <strong className="text-[#0093E5]">Rp {Number(selectedInvoiceToCancel?.totalAmount || 0).toLocaleString('id-ID')}</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-300 space-y-1">
            <p className="font-bold flex items-center gap-1">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Perhatian:
            </p>
            <p className="text-[11px] text-amber-800 dark:text-amber-300/90">
              Link pembayaran untuk tagihan ini akan dinonaktifkan secara permanen di gateway. Status tagihan akan diubah menjadi <strong className="font-bold text-rose-600 dark:text-rose-400">DIBATALKAN (CANCELLED)</strong>.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setIsCancelInvoiceModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isProcessingCancelInvoice}
              onClick={handleConfirmCancelInvoice}
            >
              Ya, Batalkan Tagihan Ini
            </Button>
          </div>
        </div>
      </Modal>

      {/* Cancel Active Subscription Confirmation Modal */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Konfirmasi Pembatalan Subskripsi Lisensi"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-300 space-y-2">
            <p className="font-bold flex items-center gap-1 text-sm text-amber-950 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Informasi Penting Pembatalan SaaS:
            </p>
            <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">
              Jika Anda membatalkan subskripsi, perpanjangan otomatis lisensi akan di-nonaktifkan. Anda <strong className="font-bold text-amber-950 dark:text-amber-100">tetap dapat mengakses seluruh fitur DigitaSuite</strong> sampai akhir periode tagihan yang sudah Anda bayar ({currentSub?.currentPeriodEnd ? new Date(currentSub.currentPeriodEnd).toLocaleDateString('id-ID') : '—'}).
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setIsCancelModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isProcessingCancelSub}
              onClick={handleConfirmCancelSubscription}
            >
              Ya, Batalkan Perpanjangan Lisensi
            </Button>
          </div>
        </div>
      </Modal>

      {/* Checkout & Voucher Input Modal */}
      <Modal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        title="Checkout Subskripsi & Gateway Pembayaran Resmi"
        size="md"
      >
        <form onSubmit={handleCheckoutSubmit} className="space-y-4">
          {checkoutError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {checkoutError}
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-700 dark:text-slate-300">Item Subskripsi:</span>
              <strong className="text-slate-900 dark:text-white font-bold">
                {checkoutType === 'MODULE_ADDON'
                  ? `Add-on Modul ${selectedModule?.name}`
                  : checkoutType === 'ADDON_OUTLET'
                  ? `Add-On Kuota Cabang (+${checkoutQuantity} Outlet)`
                  : checkoutType === 'ADDON_USER'
                  ? `Add-On Kuota Staf (+${checkoutQuantity} Pengguna)`
                  : selectedPlan?.name}
              </strong>
            </div>
            {(checkoutType === 'ADDON_OUTLET' || checkoutType === 'ADDON_USER') && (
              <div className="flex justify-between">
                <span className="text-slate-700 dark:text-slate-300">Jumlah Kuota:</span>
                <strong className="text-slate-900 dark:text-white font-bold">
                  {checkoutQuantity} {checkoutType === 'ADDON_OUTLET' ? 'Outlet / Toko' : 'Akun Pengguna'}
                </strong>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-700 dark:text-slate-300">Siklus Tagihan:</span>
              <strong className="text-slate-900 dark:text-white font-bold">{billingCycle === 'YEARLY' ? 'Tahunan (Yearly)' : 'Bulanan (Monthly)'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-700 dark:text-slate-300">Harga Asli:</span>
              <span className="text-slate-900 dark:text-white font-bold">Rp {getBasePrice().toLocaleString('id-ID')}</span>
            </div>

            {voucherDiscount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                <span>Diskon Kode Voucher:</span>
                <span>- Rp {voucherDiscount.toLocaleString('id-ID')}</span>
              </div>
            )}

            {useReferralBalance && Number(referralWallet?.balance || 0) > 0 && (
              <div className="flex justify-between text-cyan-600 dark:text-cyan-400 font-bold">
                <span>Potongan Saldo Komisi Referral:</span>
                <span>- Rp {Math.min(Number(referralWallet?.balance || 0), Math.max(0, getBasePrice() - voucherDiscount)).toLocaleString('id-ID')}</span>
              </div>
            )}

            <div className="flex justify-between pt-2 border-t font-bold text-sm text-[#0093E5]">
              <span>Total Harus Dibayar:</span>
              <span>
                Rp {Math.max(
                  0,
                  Math.max(0, getBasePrice() - voucherDiscount) -
                    (useReferralBalance ? Math.min(Number(referralWallet?.balance || 0), Math.max(0, getBasePrice() - voucherDiscount)) : 0)
                ).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Referral Balance Toggle Section */}
          {Number(referralWallet?.balance || 0) > 0 && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-emerald-400 shrink-0" />
                  Gunakan Saldo Komisi Referral
                </p>
                <p className="text-[11px] text-slate-300">
                  Saldo tersedia: <strong className="text-white font-mono">Rp {Number(referralWallet?.balance || 0).toLocaleString('id-ID')}</strong>
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={useReferralBalance}
                  onChange={(e) => setUseReferralBalance(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>
          )}

          {/* Voucher Code Input Section */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-amber-500" /> Kode Voucher / Kupon Promo (Opsional)
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="Masukkan kode promo (misal: DIGIPOS50)..."
                value={voucherCodeInput}
                onChange={(e) => setVoucherCodeInput(e.target.value)}
                className="font-mono uppercase text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleApplyVoucher}
                isLoading={isValidatingVoucher}
              >
                Gunakan
              </Button>
            </div>
            {voucherMessage && (
              <p
                className={`text-[11px] font-mono font-bold ${voucherDiscount > 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
              >
                {voucherMessage}
              </p>
            )}
          </div>

          {isStagingEnvironment && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border-2 border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                Mode Pengujian Staging (Sandbox):
              </p>
              <p className="text-[11px] leading-relaxed">
                Ini adalah invoice simulasi uji coba untuk Owner / Penguji. <strong>Jangan melakukan transfer atau pembayaran dengan uang sungguhan</strong> ke nomor QRIS / VA simulasi ini.
              </p>
            </div>
          )}

          {Math.max(
            0,
            Math.max(0, getBasePrice() - voucherDiscount) -
              (useReferralBalance ? Math.min(Number(referralWallet?.balance || 0), Math.max(0, getBasePrice() - voucherDiscount)) : 0)
          ) === 0 ? (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 space-y-1">
              <p className="font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Tagihan Rp 0 (Lunas Otomatis):
              </p>
              <p className="text-[11px] text-emerald-300/90">
                Tagihan ini sepenuhnya tertutup oleh diskon / saldo komisi referral Anda. Tidak ada transaksi transfer bank yang diperlukan. Lisensi akan langsung aktif saat tombol diklik.
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-bold text-[#0093E5] flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> Keamanan Pembayaran Gateway Resmi:
              </p>
              <p className="text-[11px]">
                Setelah mengklik tombol di bawah, Anda akan diarahkan ke halaman pembayaran resmi yang aman dan terenkripsi. Pilihan pembayaran tersedia via <strong>QRIS, Virtual Account Bank (BCA, Mandiri, BNI, BRI), E-Wallet, dan Kartu Debit/Kredit</strong>.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsCheckoutModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="gradient-tenant"
              isLoading={isProcessingCheckout}
              disabled={isStagingActionDisabled}
              leftIcon={
                Math.max(
                  0,
                  Math.max(0, getBasePrice() - voucherDiscount) -
                    (useReferralBalance ? Math.min(Number(referralWallet?.balance || 0), Math.max(0, getBasePrice() - voucherDiscount)) : 0)
                ) === 0 ? (
                  <Zap className="w-4 h-4" />
                ) : (
                  <ExternalLink className="w-4 h-4" />
                )
              }
            >
              {isStagingActionDisabled
                ? 'Pembayaran Dinonaktifkan di Staging'
                : Math.max(
                    0,
                    Math.max(0, getBasePrice() - voucherDiscount) -
                      (useReferralBalance ? Math.min(Number(referralWallet?.balance || 0), Math.max(0, getBasePrice() - voucherDiscount)) : 0)
                  ) === 0
                ? 'Aktifkan Langganan Sekarang (Bebas Biaya)'
                : 'Bayar Sekarang (Buka Gateway)'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
