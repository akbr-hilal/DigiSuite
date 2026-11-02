'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import * as XLSX from 'xlsx';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import {
  digiStockApi,
  DigiStockItem,
  DigiStockSummaryResponse,
  DigiStockMovementItem,
  DigiStockTransfer,
  DigiStockSupplier,
  DigiStockPurchaseOrder,
  DigiStockConsolidationResponse,
  DigiStockBranchSummary,
  DigiStockMatrixItem,
  ImportStockItemRow,
} from '@/services/api/digistock-api';
import { digiPosApi, PosCategoryItem, PosModifierGroupItem } from '@/services/api/digipos-api';
import { StockCategoriesTab } from '@/components/digistock/stock-categories-tab';
import { StockModifiersTab } from '@/components/digistock/stock-modifiers-tab';
import { StockAddProductModal } from '@/components/digistock/stock-add-product-modal';
import { profileApi, TenantReportSettings } from '@/services/api/profile-api';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/form-controls';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Warehouse,
  ShieldAlert,
  CheckCircle2,
  Package,
  AlertTriangle,
  Plus,
  ArrowRight,
  Sparkles,
  Boxes,
  Check,
  RefreshCw,
  History,
  ArrowUpRight,
  ArrowDownLeft,
  SlidersHorizontal,
  XCircle,
  Truck,
  Building,
  FileText,
  Send,
  CheckSquare,
  ShoppingCart,
  Phone,
  MapPin,
  Store,
  Trash2,
  Edit3,
  ArrowLeftRight,
  Calendar,
  Printer,
  Download,
  Upload,
  FileSpreadsheet,
  Eye,
  Info,
  ExternalLink,
  TrendingUp,
  Layers,
  ChevronDown,
  PackagePlus,
} from 'lucide-react';
import { StockAnalyticsView } from '@/components/digistock/stock-analytics-view';

const formatRupiah = (val: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val);
};

export default function DigiStockModulePage() {
  const searchParams = useSearchParams();
  const queryTab = searchParams ? searchParams.get('tab') : null;
  const { user } = useAuthStore();
  const { outlets, activeOutlet } = useOutletStore();

  // Branch / Outlet Scope: Synchronized with top navbar global selector
  const isOwnerOrAdmin = user?.role === 'OWNER' || user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const effectiveOutletId = isOwnerOrAdmin
    ? (activeOutlet?.id || 'ALL')
    : (user?.primaryOutletId || activeOutlet?.id || outlets[0]?.id || '');
  const isAllSelected = effectiveOutletId === 'ALL';
  const currentOutletName = isAllSelected
    ? 'Semua Cabang (Konsolidasi)'
    : (activeOutlet?.name || outlets.find((o) => o.id === effectiveOutletId)?.name || 'Cabang');

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<
    'ITEMS' | 'CATEGORIES' | 'MODIFIERS' | 'TRANSFERS' | 'PURCHASE_ORDERS' | 'MOVEMENTS' | 'ANALYTICS'
  >(
    queryTab === 'CATEGORIES' ||
      queryTab === 'MODIFIERS' ||
      queryTab === 'TRANSFERS' ||
      queryTab === 'PURCHASE_ORDERS' ||
      queryTab === 'MOVEMENTS' ||
      queryTab === 'ANALYTICS'
      ? queryTab
      : 'ITEMS'
  );

  useEffect(() => {
    if (
      queryTab === 'ITEMS' ||
      queryTab === 'CATEGORIES' ||
      queryTab === 'MODIFIERS' ||
      queryTab === 'TRANSFERS' ||
      queryTab === 'PURCHASE_ORDERS' ||
      queryTab === 'MOVEMENTS' ||
      queryTab === 'ANALYTICS'
    ) {
      setActiveTab(queryTab);
    }
  }, [queryTab]);

  // Mobile Tab Dropdown ("Kotak Nyusun") State (< 1280px / xl:hidden)
  const [isMobileStockMenuOpen, setIsMobileStockMenuOpen] = useState(false);
  const stockMenuDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (stockMenuDropdownRef.current && !stockMenuDropdownRef.current.contains(e.target as Node)) {
        setIsMobileStockMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ---------------------------------------------------------------------------
  // Tab 1: ITEMS (Persediaan Cabang) State
  // ---------------------------------------------------------------------------
  const [summary, setSummary] = useState<DigiStockSummaryResponse | null>(null);
  const [stockItems, setStockItems] = useState<DigiStockItem[]>([]);
  const [categories, setCategories] = useState<PosCategoryItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<PosModifierGroupItem[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isLoadingModifiers, setIsLoadingModifiers] = useState(false);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [isLoadingItems, setIsLoadingItems] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AMAN' | 'MENIPIS' | 'HABIS'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Opname Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<DigiStockItem | null>(null);
  const [adjustOutletId, setAdjustOutletId] = useState<string>('');
  const [adjustType, setAdjustType] = useState<'RESTOCK' | 'DAMAGE_SPOILED' | 'MANUAL_ADJUSTMENT'>('RESTOCK');
  const [adjustQty, setAdjustQty] = useState<number | ''>('');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [isSubmittingAdjust, setIsSubmittingAdjust] = useState(false);
  const [adjustError, setAdjustError] = useState('');

  // Owner Multi-Branch Consolidation State
  const isOwner = user?.role === 'OWNER' || user?.role === 'SUPERADMIN';
  const canImportExcel =
    user?.role === 'OWNER' ||
    user?.role === 'ADMIN' ||
    user?.role === 'GUDANG' ||
    user?.role === 'SUPERADMIN';
  const showConsolidationDashboard = isOwner && isAllSelected;

  const [consolidationData, setConsolidationData] = useState<DigiStockConsolidationResponse | null>(null);
  const [isLoadingConsolidation, setIsLoadingConsolidation] = useState(false);
  const [disparityOnlyFilter, setDisparityOnlyFilter] = useState(false);
  const [consolidationSearch, setConsolidationSearch] = useState('');
  const [isPrintReportModalOpen, setIsPrintReportModalOpen] = useState(false);
  const [tenantReportSettings, setTenantReportSettings] = useState<TenantReportSettings | null>(null);
  const [printOrientation, setPrintOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [printShowValuation, setPrintShowValuation] = useState<boolean>(true);
  const [printShowHealthScore, setPrintShowHealthScore] = useState<boolean>(true);
  const [isFetchingReportSettings, setIsFetchingReportSettings] = useState(false);

  // Excel Import State (Admin Gudang & Owner)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importOutletId, setImportOutletId] = useState('');
  const [importMode, setImportMode] = useState<'UPSERT' | 'CREATE_ONLY'>('UPSERT');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<
    Array<ImportStockItemRow & { isValid: boolean; errorNote?: string }>
  >([]);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [isSubmittingImport, setIsSubmittingImport] = useState(false);
  const [importError, setImportError] = useState('');
  const [isDraggingExcel, setIsDraggingExcel] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ---------------------------------------------------------------------------
  // Tab 2: TRANSFERS (Transfer Antar Cabang) State
  // ---------------------------------------------------------------------------
  const [transfers, setTransfers] = useState<DigiStockTransfer[]>([]);
  const [isLoadingTransfers, setIsLoadingTransfers] = useState(false);
  const [transferStatusFilter, setTransferStatusFilter] = useState('ALL');
  const [transferSearch, setTransferSearch] = useState('');

  // Create Transfer Modal
  const [isCreateTransferOpen, setIsCreateTransferOpen] = useState(false);
  const [transferFromOutlet, setTransferFromOutlet] = useState<string>('');
  const [transferToOutlet, setTransferToOutlet] = useState<string>('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferLines, setTransferLines] = useState<Array<{ productId: string; quantity: number; notes: string }>>([
    { productId: '', quantity: 1, notes: '' },
  ]);
  const [transferSourceItems, setTransferSourceItems] = useState<DigiStockItem[]>([]);
  const [isLoadingTransferItems, setIsLoadingTransferItems] = useState(false);
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState(false);
  const [createTransferError, setCreateTransferError] = useState('');

  // Transfer Detail & Receive Modal
  const [selectedTransfer, setSelectedTransfer] = useState<DigiStockTransfer | null>(null);
  const [isTransferDetailOpen, setIsTransferDetailOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // ---------------------------------------------------------------------------
  // Tab 3: PURCHASE ORDERS & SUPPLIERS State
  // ---------------------------------------------------------------------------
  const [poSubTab, setPoSubTab] = useState<'ORDERS' | 'SUPPLIERS'>('ORDERS');
  const [purchaseOrders, setPurchaseOrders] = useState<DigiStockPurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<DigiStockSupplier[]>([]);
  const [isLoadingPO, setIsLoadingPO] = useState(false);
  const [isLoadingSuppliers, setIsLoadingSuppliers] = useState(false);
  const [poStatusFilter, setPoStatusFilter] = useState('ALL');
  const [poSearch, setPoSearch] = useState('');

  // Create PO Modal
  const [isCreatePoOpen, setIsCreatePoOpen] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poOutletId, setPoOutletId] = useState('');
  const [poExpectedDate, setPoExpectedDate] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [poLines, setPoLines] = useState<Array<{ productId: string; orderedQuantity: number; unitCost: number; unit: string }>>([
    { productId: '', orderedQuantity: 10, unitCost: 0, unit: 'Pcs' },
  ]);
  const [isSubmittingPo, setIsSubmittingPo] = useState(false);
  const [createPoError, setCreatePoError] = useState('');

  // Receive PO Modal
  const [selectedPo, setSelectedPo] = useState<DigiStockPurchaseOrder | null>(null);
  const [isReceivePoOpen, setIsReceivePoOpen] = useState(false);
  const [receiveNotes, setReceiveNotes] = useState('');

  // Supplier Management Modal
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supplierForm, setSupplierForm] = useState({
    id: '',
    name: '',
    contactPerson: '',
    phoneNumber: '',
    email: '',
    address: '',
    category: 'Bahan Baku',
    paymentTerms: 'COD',
  });
  const [isSavingSupplier, setIsSavingSupplier] = useState(false);
  const [supplierError, setSupplierError] = useState('');

  // ---------------------------------------------------------------------------
  // Tab 4: MOVEMENTS (Kartu Stok) State
  // ---------------------------------------------------------------------------
  const [movements, setMovements] = useState<DigiStockMovementItem[]>([]);
  const [isLoadingMovements, setIsLoadingMovements] = useState(false);
  const [movementTypeFilter, setMovementTypeFilter] = useState('ALL');
  const [movementReasonFilter, setMovementReasonFilter] = useState('ALL');

  // ---------------------------------------------------------------------------
  // Custom Confirmation & Feedback Modal States (Replaces browser alert/confirm)
  // ---------------------------------------------------------------------------
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    warningNote?: string;
    confirmLabel: string;
    confirmVariant: 'gradient-tenant' | 'danger' | 'warning' | 'primary';
    iconType?: 'SHIP' | 'RECEIVE' | 'WARNING';
    onConfirm: () => Promise<void> | void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    warningNote: '',
    confirmLabel: 'Konfirmasi',
    confirmVariant: 'gradient-tenant',
    iconType: 'SHIP',
    onConfirm: () => {},
  });

  const [feedbackModal, setFeedbackModal] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: 'error',
    title: '',
    message: '',
  });

  // Sync adjust outlet default with active outlet
  useEffect(() => {
    const targetId = effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || '');
    if (targetId) {
      setAdjustOutletId(targetId);
      setTransferFromOutlet(targetId);
      setPoOutletId(targetId);
    }
  }, [effectiveOutletId, outlets]);

  // Fetch Categories & Modifiers
  const fetchStockCategories = useCallback(async () => {
    setIsLoadingCategories(true);
    try {
      const cats = await digiPosApi.getCategories();
      setCategories(cats || []);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setIsLoadingCategories(false);
    }
  }, []);

  const fetchStockModifiers = useCallback(async () => {
    setIsLoadingModifiers(true);
    try {
      const mods = await digiPosApi.getModifierGroups();
      setModifierGroups(mods || []);
    } catch (err) {
      console.error('Failed to load modifiers:', err);
    } finally {
      setIsLoadingModifiers(false);
    }
  }, []);

  useEffect(() => {
    fetchStockCategories();
    fetchStockModifiers();
  }, [fetchStockCategories, fetchStockModifiers]);

  // ---------------------------------------------------------------------------
  // Fetch Functions
  // ---------------------------------------------------------------------------
  const fetchSummary = useCallback(async () => {
    setIsLoadingSummary(true);
    try {
      const data = await digiStockApi.getSummary(effectiveOutletId !== 'ALL' ? effectiveOutletId : undefined);
      setSummary(data);
    } catch (err) {
      console.error('Failed to fetch stock summary:', err);
    } finally {
      setIsLoadingSummary(false);
    }
  }, [effectiveOutletId]);

  const fetchStockItems = useCallback(async () => {
    setIsLoadingItems(true);
    try {
      const items = await digiStockApi.getItems({
        outletId: effectiveOutletId !== 'ALL' ? effectiveOutletId : undefined,
        search: searchQuery.trim() || undefined,
        categoryId: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setStockItems(items || []);
    } catch (err) {
      console.error('Failed to fetch stock items:', err);
    } finally {
      setIsLoadingItems(false);
    }
  }, [effectiveOutletId, searchQuery, categoryFilter, statusFilter]);

  const fetchTransfers = useCallback(async () => {
    setIsLoadingTransfers(true);
    try {
      const res = await digiStockApi.getTransfers({
        status: transferStatusFilter !== 'ALL' ? transferStatusFilter : undefined,
        search: transferSearch.trim() || undefined,
      });
      setTransfers(res?.items || []);
    } catch (err) {
      console.error('Failed to fetch transfers:', err);
    } finally {
      setIsLoadingTransfers(false);
    }
  }, [transferStatusFilter, transferSearch]);

  const fetchSuppliers = useCallback(async () => {
    setIsLoadingSuppliers(true);
    try {
      const data = await digiStockApi.getSuppliers();
      setSuppliers(data || []);
      if (data && data.length > 0 && !poSupplierId) {
        setPoSupplierId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch suppliers:', err);
    } finally {
      setIsLoadingSuppliers(false);
    }
  }, [poSupplierId]);

  const fetchPurchaseOrders = useCallback(async () => {
    setIsLoadingPO(true);
    try {
      const res = await digiStockApi.getPurchaseOrders({
        status: poStatusFilter !== 'ALL' ? poStatusFilter : undefined,
        search: poSearch.trim() || undefined,
      });
      setPurchaseOrders(res?.items || []);
    } catch (err) {
      console.error('Failed to fetch purchase orders:', err);
    } finally {
      setIsLoadingPO(false);
    }
  }, [poStatusFilter, poSearch]);

  const fetchMovements = useCallback(async () => {
    setIsLoadingMovements(true);
    try {
      const res = await digiStockApi.getMovements({
        outletId: effectiveOutletId !== 'ALL' ? effectiveOutletId : undefined,
        type: movementTypeFilter !== 'ALL' ? movementTypeFilter : undefined,
        reason: movementReasonFilter !== 'ALL' ? movementReasonFilter : undefined,
        limit: 50,
      });
      setMovements(res?.items || []);
    } catch (err) {
      console.error('Failed to fetch movements:', err);
    } finally {
      setIsLoadingMovements(false);
    }
  }, [effectiveOutletId, movementTypeFilter, movementReasonFilter]);

  const fetchConsolidation = useCallback(async () => {
    setIsLoadingConsolidation(true);
    try {
      const data = await digiStockApi.getConsolidation();
      setConsolidationData(data);
    } catch (err) {
      console.error('Failed to fetch consolidation data:', err);
    } finally {
      setIsLoadingConsolidation(false);
    }
  }, []);

  // Trigger Data Loads on tab change or activeOutlet change
  useEffect(() => {
    fetchSummary();
    if (activeTab === 'ITEMS') {
      fetchStockItems();
      if (isAllSelected && isOwner) {
        fetchConsolidation();
      }
    } else if (activeTab === 'TRANSFERS') {
      fetchTransfers();
      fetchStockItems();
    } else if (activeTab === 'PURCHASE_ORDERS') {
      fetchSuppliers();
      fetchPurchaseOrders();
      fetchStockItems();
    } else if (activeTab === 'MOVEMENTS') {
      fetchMovements();
    } else if (activeTab === 'CATEGORIES') {
      fetchStockCategories();
    } else if (activeTab === 'MODIFIERS') {
      fetchStockModifiers();
    }
  }, [
    fetchSummary,
    fetchStockItems,
    fetchConsolidation,
    fetchTransfers,
    fetchSuppliers,
    fetchPurchaseOrders,
    fetchMovements,
    fetchStockCategories,
    fetchStockModifiers,
    activeTab,
    effectiveOutletId,
    isAllSelected,
    isOwner,
  ]);

  // Dynamically load stock catalog for the selected sender branch in Transfer Modal
  useEffect(() => {
    if (!isCreateTransferOpen) return;
    const targetOutletId =
      transferFromOutlet || (effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || ''));
    if (!targetOutletId) return;

    let isMounted = true;
    setIsLoadingTransferItems(true);

    digiStockApi
      .getItems({ outletId: targetOutletId })
      .then((items) => {
        if (!isMounted) return;
        const availableItems = items || [];
        setTransferSourceItems(availableItems);
        // Bind first product to empty transfer lines
        setTransferLines((prev) =>
          prev.map((line) => ({
            ...line,
            productId: line.productId || availableItems[0]?.id || '',
          }))
        );
      })
      .catch((err) => {
        console.error('Failed to load transfer source items:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingTransferItems(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isCreateTransferOpen, transferFromOutlet, effectiveOutletId, outlets]);

  // ---------------------------------------------------------------------------
  // Handlers: Owner Multi-Branch Consolidation & Quick Disparity Transfer
  // ---------------------------------------------------------------------------
  const handleQuickTransferFromDisparity = (
    productId: string,
    fromOutletName?: string,
    toOutletName?: string
  ) => {
    const fromOutlet = outlets.find((o) => o.name === fromOutletName) || outlets[0];
    const toOutlet =
      outlets.find((o) => o.name === toOutletName) ||
      outlets.find((o) => o.id !== fromOutlet?.id) ||
      outlets[1];

    setTransferFromOutlet(fromOutlet?.id || '');
    setTransferToOutlet(toOutlet?.id || '');
    setTransferNotes(`Transfer penyeimbang stok (Rekomendasi Deteksi Disparitas DigitaStock)`);
    setTransferLines([{ productId, quantity: 5, notes: 'Penyeimbangan stok' }]);
    setCreateTransferError('');
    setIsCreateTransferOpen(true);
  };

  const handleOpenPrintReport = async () => {
    setIsFetchingReportSettings(true);
    try {
      const profile = await profileApi.getTenantProfile();
      if (profile?.reportSettings) {
        setTenantReportSettings(profile.reportSettings);
        setPrintOrientation(profile.reportSettings.defaultOrientation || 'landscape');
        setPrintShowValuation(profile.reportSettings.showValuation ?? true);
        setPrintShowHealthScore(profile.reportSettings.showHealthScore ?? true);
      }
    } catch (e) {
      console.error('Failed to load tenant report settings for print:', e);
    } finally {
      setIsFetchingReportSettings(false);
    }

    if (!consolidationData) {
      await fetchConsolidation();
    }
    setIsPrintReportModalOpen(true);
  };

  // ---------------------------------------------------------------------------
  // Dedicated Isolated Print Engine (Iframe & New Tab Fallback)
  // Fixes browser white blank page issue caused by modal/parent overflow clipping
  // ---------------------------------------------------------------------------
  const generatePrintableDocumentHtml = (reportContentHtml: string) => {
    const headStyles = typeof document !== 'undefined'
      ? Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
          .map((el) => el.outerHTML)
          .join('\n')
      : '';

    const orientation = printOrientation === 'landscape' ? 'landscape' : 'portrait';
    const docTitle =
      tenantReportSettings?.documentTitle ||
      'LAPORAN KONSOLIDASI & DETEKSI STOK MULTI-CABANG';

    return `
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${docTitle}</title>
          ${headStyles}
          <style>
            @page {
              size: A4 ${orientation};
              margin: 8mm;
            }
            html, body {
              background: #ffffff !important;
              background-color: #ffffff !important;
              color: #0f172a !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
              margin: 0 !important;
              padding: 0 !important;
              font-size: 11px !important;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
              box-sizing: border-box !important;
            }
            #print-consolidation-report {
              width: 100% !important;
              max-width: 100% !important;
              border: none !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              padding: 0 !important;
              margin: 0 !important;
              background: #ffffff !important;
              color: #0f172a !important;
            }
            /* Clean up any dark mode classes inside the printed report paper */
            .dark\\:bg-slate-950, .dark\\:bg-slate-900, .dark\\:bg-slate-900\\/50 {
              background-color: #ffffff !important;
            }
            .dark\\:text-white, .dark\\:text-slate-100, .dark\\:text-slate-200 {
              color: #0f172a !important;
            }
            .dark\\:text-slate-400 {
              color: #475569 !important;
            }
            .dark\\:border-slate-800 {
              border-color: #cbd5e1 !important;
            }
            .dark\\:border-white {
              border-color: #0f172a !important;
            }
            .print-avoid-break {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            table {
              width: 100% !important;
              border-collapse: collapse !important;
            }
            th, td {
              border: 1px solid #cbd5e1 !important;
              padding: 6px 8px !important;
            }
            thead th {
              background-color: #f1f5f9 !important;
              color: #1e293b !important;
              font-weight: 700 !important;
            }
            tr {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            thead {
              display: table-header-group !important;
            }
            .no-print {
              display: flex;
              gap: 8px;
              justify-content: flex-end;
              margin-bottom: 16px;
              padding: 12px 16px;
              background: #f8fafc;
              border-bottom: 1px solid #e2e8f0;
            }
            @media print {
              .no-print { display: none !important; }
              body { padding: 0 !important; }
            }
          </style>
        </head>
        <body class="bg-white text-slate-900">
          <div class="no-print">
            <button onclick="window.print()" style="padding: 8px 16px; background: #7c3aed; color: #ffffff; border: none; border-radius: 8px; font-weight: bold; cursor: pointer; display: flex; align-items: center; gap: 6px;">
              🖨️ Cetak / Unduh PDF
            </button>
            <button onclick="window.close()" style="padding: 8px 16px; background: #e2e8f0; color: #334155; border: none; border-radius: 8px; font-weight: bold; cursor: pointer;">
              Tutup
            </button>
          </div>
          <div style="padding: 12px 16px;">
            ${reportContentHtml}
          </div>
        </body>
      </html>
    `;
  };

  const handleExecutePrintReport = () => {
    const reportElem = document.getElementById('print-consolidation-report');
    if (!reportElem) {
      window.print();
      return;
    }

    // Clean up existing print iframe
    const oldIframe = document.getElementById('digistock-print-iframe');
    if (oldIframe) {
      oldIframe.remove();
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'digistock-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.bottom = '0';
    iframe.style.right = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.border = 'none';
    iframe.style.opacity = '0.01';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) {
      window.print();
      return;
    }

    const html = generatePrintableDocumentHtml(reportElem.outerHTML);

    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Error invoking iframe print:', err);
        window.print();
      }
    }, 350);
  };

  const handleOpenPrintTab = () => {
    const reportElem = document.getElementById('print-consolidation-report');
    if (!reportElem) return;

    const printWin = window.open('', '_blank');
    if (!printWin) {
      alert('Gagal membuka tab baru. Izinkan pop-up di browser Anda.');
      return;
    }

    const html = generatePrintableDocumentHtml(reportElem.outerHTML);
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  // ---------------------------------------------------------------------------
  // Handlers: Excel Stock Export, Import & Template Download
  // ---------------------------------------------------------------------------
  const handleExportStockExcel = () => {
    try {
      if (!stockItems || stockItems.length === 0) {
        alert('Tidak ada data stok barang untuk diekspor pada filter cabang ini.');
        return;
      }

      const rows = stockItems.map((item, idx) => ({
        'No': idx + 1,
        'SKU': item.sku || '-',
        'Nama Produk': item.name || '-',
        'Kategori': item.category || 'Umum',
        'Stok Fisik': item.stock ?? 0,
        'Stok Minimum': item.minStock ?? 5,
        'Satuan': item.unit || 'Pcs',
        'Status Stok': item.status || (item.stock <= 0 ? 'HABIS' : item.stock <= (item.minStock || 5) ? 'MENIPIS' : 'AMAN'),
        'Harga Jual (Rp)': item.price || 0,
        'Harga Modal HPP (Rp)': item.costPrice || 0,
        'Total Valuasi Aset (Rp)': (item.stock ?? 0) * (item.costPrice || 0),
        'Lokasi Rak': item.shelfLocation || '-',
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Stok');

      const maxCols = Object.keys(rows[0] || {}).map((key) => ({
        wch: Math.max(key.length + 3, 14),
      }));
      worksheet['!cols'] = maxCols;

      const dateStr = new Date().toISOString().split('T')[0];
      const safeBranch = currentOutletName.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `Data_Stok_${safeBranch}_${dateStr}.xlsx`;
      XLSX.writeFile(workbook, filename);
    } catch (err) {
      console.error('Failed to export stock excel:', err);
      alert('Gagal mengekspor data ke Excel.');
    }
  };

  const handleDownloadTemplate = () => {
    try {
      const headers = [
        'SKU',
        'Nama Produk',
        'Kategori',
        'Harga Jual',
        'Harga Modal (HPP)',
        'Stok Awal',
        'Stok Minimum',
        'Satuan',
        'Lokasi Rak',
      ];
      const sampleData = [
        headers,
        ['PRD-001', 'Kopi Susu Gula Aren 250ml', 'Minuman', 18000, 9000, 50, 10, 'Botol', 'Rak A-01'],
        ['PRD-002', 'Croissant Butter Original', 'Makanan', 22000, 12000, 30, 5, 'Pcs', 'Rak B-02'],
        ['PRD-003', 'Earl Grey Tea Latte 300ml', 'Minuman', 20000, 10000, 40, 10, 'Cup', 'Rak A-03'],
      ];

      const ws = XLSX.utils.aoa_to_sheet(sampleData);

      const guideData = [
        ['PANDUAN PENGISIAN TEMPLATE IMPORT DIGISTOCK'],
        [''],
        ['Kolom', 'Wajib / Opsional', 'Deskripsi & Format'],
        ['SKU', 'Opsional', 'Kode unik produk (contoh: PRD-001). Jika dikosongkan, sistem membuat otomatis.'],
        ['Nama Produk', 'WAJIB', 'Nama lengkap produk / item inventaris.'],
        ['Kategori', 'Opsional', 'Nama kategori (contoh: Minuman, Makanan). Kategori baru otomatis dibuat.'],
        ['Harga Jual', 'Opsional', 'Harga jual ke pelanggan dalam format angka tanpa simbol (contoh: 18000).'],
        ['Harga Modal (HPP)', 'Opsional', 'Harga pokok pembelian / modal produk (contoh: 9000).'],
        ['Stok Awal', 'WAJIB', 'Jumlah fisik persediaan awal di cabang target (angka bulat >= 0).'],
        ['Stok Minimum', 'Opsional', 'Batas aman peringatan stok menipis (default: 5).'],
        ['Satuan', 'Opsional', 'Satuan hitung unit (contoh: Pcs, Botol, Box). Default: Pcs.'],
        ['Lokasi Rak', 'Opsional', 'Kode lokasi penyimpanan di gudang/toko (contoh: Rak A-01).'],
      ];
      const wsGuide = XLSX.utils.aoa_to_sheet(guideData);

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Template Data Stok');
      XLSX.utils.book_append_sheet(wb, wsGuide, 'Panduan Pengisian');

      XLSX.writeFile(wb, 'Template_Import_Stok_DigitaStock.xlsx');
    } catch (err: any) {
      console.error('Failed to download template:', err);
    }
  };

  const handleOpenImportModal = () => {
    const targetId = effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || '');
    setImportOutletId(targetId);
    setImportMode('UPSERT');
    setImportFile(null);
    setParsedRows([]);
    setImportError('');
    setIsImportModalOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processExcelFile = (file: File) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext || '')) {
      setImportError('Format file tidak didukung. Mohon gunakan file .xlsx, .xls, atau .csv');
      setImportFile(null);
      setParsedRows([]);
      return;
    }
    setImportFile(file);
    setImportError('');
    setIsParsingExcel(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const firstSheetName = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheetName];
        const data = XLSX.utils.sheet_to_json<any>(ws, { header: 1 });

        if (!data || data.length < 2) {
          setImportError('File Excel kosong atau tidak memiliki baris data.');
          setParsedRows([]);
          setIsParsingExcel(false);
          return;
        }

        const headerRow: string[] = (data[0] || []).map((h: any) =>
          String(h || '').trim().toLowerCase()
        );
        const findColIndex = (keywords: string[]) =>
          headerRow.findIndex((col) => keywords.some((k) => col.includes(k)));

        const skuIdx = findColIndex(['sku', 'kode']);
        const nameIdx = findColIndex(['nama', 'produk', 'item', 'name']);
        const catIdx = findColIndex(['kategori', 'category']);
        const priceIdx = findColIndex(['harga jual', 'jual', 'price']);
        const costPriceIdx = findColIndex(['harga modal', 'hpp', 'modal', 'cost', 'beli']);
        const stockIdx = findColIndex(['stok', 'qty', 'jumlah', 'quantity', 'stock']);
        const minStockIdx = findColIndex(['minimum', 'min']);
        const unitIdx = findColIndex(['satuan', 'unit']);
        const shelfIdx = findColIndex(['rak', 'lokasi', 'shelf']);

        if (nameIdx === -1) {
          setImportError('Kolom "Nama Produk" tidak ditemukan pada baris header file Excel.');
          setParsedRows([]);
          setIsParsingExcel(false);
          return;
        }

        const rows: Array<ImportStockItemRow & { isValid: boolean; errorNote?: string }> = [];

        for (let i = 1; i < data.length; i++) {
          const r = data[i];
          if (!r || r.length === 0 || r.every((cell: any) => cell === undefined || cell === '')) {
            continue;
          }

          const name = String(r[nameIdx] || '').trim();
          const sku = skuIdx !== -1 && r[skuIdx] !== undefined ? String(r[skuIdx]).trim() : '';
          const category = catIdx !== -1 && r[catIdx] !== undefined ? String(r[catIdx]).trim() : '';
          const price = priceIdx !== -1 && !isNaN(Number(r[priceIdx])) ? Number(r[priceIdx]) : 0;
          const costPrice =
            costPriceIdx !== -1 && !isNaN(Number(r[costPriceIdx])) ? Number(r[costPriceIdx]) : 0;
          const rawStock = stockIdx !== -1 ? Number(r[stockIdx]) : 0;
          const stock = !isNaN(rawStock) ? rawStock : 0;
          const minStock =
            minStockIdx !== -1 && !isNaN(Number(r[minStockIdx])) ? Number(r[minStockIdx]) : 5;
          const unit = unitIdx !== -1 && r[unitIdx] !== undefined ? String(r[unitIdx]).trim() : 'Pcs';
          const shelfLocation =
            shelfIdx !== -1 && r[shelfIdx] !== undefined ? String(r[shelfIdx]).trim() : '';

          let isValid = true;
          let errorNote = '';

          if (!name) {
            isValid = false;
            errorNote = 'Nama produk wajib diisi';
          } else if (isNaN(stock) || stock < 0) {
            isValid = false;
            errorNote = 'Stok harus berupa angka >= 0';
          }

          rows.push({
            sku,
            name,
            category,
            price,
            costPrice,
            stock,
            minStock,
            unit,
            shelfLocation,
            isValid,
            errorNote,
          });
        }

        if (rows.length === 0) {
          setImportError('Tidak ditemukan baris data produk yang valid di dalam file.');
        }

        setParsedRows(rows);
      } catch (err: any) {
        setImportError(`Gagal membaca file Excel: ${err.message}`);
      } finally {
        setIsParsingExcel(false);
      }
    };
    reader.onerror = () => {
      setImportError('Gagal membaca file.');
      setIsParsingExcel(false);
    };
    reader.readAsBinaryString(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingExcel(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingExcel(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingExcel(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processExcelFile(file);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processExcelFile(file);
    }
  };

  const handleExecuteImport = async () => {
    if (!importOutletId) {
      setImportError('Silakan pilih cabang tujuan impor.');
      return;
    }
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      setImportError('Tidak ada baris data valid untuk diimpor.');
      return;
    }

    setIsSubmittingImport(true);
    setImportError('');
    try {
      const res = await digiStockApi.importExcel({
        outletId: importOutletId,
        mode: importMode,
        items: validRows.map(({ isValid, errorNote, ...item }) => item),
      });

      setIsImportModalOpen(false);
      setParsedRows([]);
      setImportFile(null);

      setFeedbackModal({
        isOpen: true,
        type: 'success',
        title: 'Impor Excel Berhasil',
        message:
          res.message ||
          `${res.createdCount} produk baru dibuat, ${res.updatedCount} stok diperbarui.`,
      });

      fetchSummary();
      fetchStockItems();
      if (isAllSelected && isOwner) fetchConsolidation();
      if (activeTab === 'MOVEMENTS') fetchMovements();
    } catch (err: any) {
      setImportError(err.response?.data?.message || err.message || 'Gagal memproses impor data.');
    } finally {
      setIsSubmittingImport(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: Opname
  // ---------------------------------------------------------------------------
  const handleOpenAdjustModal = (product?: DigiStockItem) => {
    if (product) {
      setSelectedProduct(product);
    } else if (stockItems.length > 0) {
      setSelectedProduct(stockItems[0]);
    }
    setAdjustOutletId(effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || ''));
    setAdjustType('RESTOCK');
    setAdjustQty('');
    setAdjustNotes('');
    setAdjustError('');
    setIsAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    if (adjustQty === '' || Number(adjustQty) < 0) {
      setAdjustError('Jumlah kuantitas harus valid.');
      return;
    }

    setIsSubmittingAdjust(true);
    setAdjustError('');

    try {
      await digiStockApi.adjustStock({
        productId: selectedProduct.id,
        outletId: adjustOutletId || (effectiveOutletId !== 'ALL' ? effectiveOutletId : outlets[0]?.id),
        adjustmentType: adjustType,
        quantity: Number(adjustQty),
        notes: adjustNotes.trim() || undefined,
      });

      setIsAdjustModalOpen(false);
      fetchSummary();
      fetchStockItems();
      if (activeTab === 'MOVEMENTS') fetchMovements();
    } catch (err: any) {
      setAdjustError(err.response?.data?.message || err.message || 'Gagal menyesuaikan stok.');
    } finally {
      setIsSubmittingAdjust(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: Inter-Branch Transfers
  // ---------------------------------------------------------------------------
  const handleOpenCreateTransfer = () => {
    const fromId = effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || '');
    setTransferFromOutlet(fromId);
    const otherOutlet = outlets.find((o) => o.id !== fromId) || outlets[1] || outlets[0];
    setTransferToOutlet(otherOutlet?.id || '');
    setTransferNotes('');
    setTransferLines([{ productId: transferSourceItems[0]?.id || stockItems[0]?.id || '', quantity: 1, notes: '' }]);
    setCreateTransferError('');
    setIsCreateTransferOpen(true);
  };

  const handleAddTransferLine = () => {
    const defaultProdId = transferSourceItems[0]?.id || stockItems[0]?.id || '';
    setTransferLines([...transferLines, { productId: defaultProdId, quantity: 1, notes: '' }]);
  };

  const handleRemoveTransferLine = (index: number) => {
    setTransferLines(transferLines.filter((_, i) => i !== index));
  };

  const handleCreateTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateTransferError('');

    if (transferFromOutlet === transferToOutlet) {
      setCreateTransferError('Cabang asal dan cabang tujuan tidak boleh sama.');
      return;
    }

    const validLines = transferLines.filter((l) => l.productId && l.quantity > 0);
    if (validLines.length === 0) {
      setCreateTransferError('Harap tambahkan minimal 1 produk dengan jumlah lebih dari 0.');
      return;
    }

    const availableItems = transferSourceItems.length > 0 ? transferSourceItems : stockItems;
    for (const line of validLines) {
      const item = availableItems.find((p) => p.id === line.productId);
      const avail = item ? Math.max(0, Number(item.stock || 0)) : 0;
      if (avail <= 0) {
        setCreateTransferError(`Produk "${item?.name || 'Item'}" memiliki stok 0 di cabang asal sehingga tidak dapat ditransfer.`);
        return;
      }
      if (Number(line.quantity) > avail) {
        setCreateTransferError(
          `Jumlah transfer untuk "${item?.name}" (${line.quantity}) melebihi stok yang tersedia di cabang pengirim (${avail} ${item?.unit || 'Pcs'}).`
        );
        return;
      }
    }

    setIsSubmittingTransfer(true);
    try {
      await digiStockApi.createTransfer({
        fromOutletId: transferFromOutlet,
        toOutletId: transferToOutlet,
        notes: transferNotes.trim() || undefined,
        items: validLines,
      });
      setIsCreateTransferOpen(false);
      fetchTransfers();
      fetchSummary();
    } catch (err: any) {
      setCreateTransferError(err.response?.data?.message || err.message || 'Gagal membuat transfer stok.');
    } finally {
      setIsSubmittingTransfer(false);
    }
  };

  const handleOpenShipTransferConfirm = (transfer: DigiStockTransfer) => {
    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Pengiriman Transfer Stok',
      description: `Kirim barang transfer #${transfer.transferNumber} dari ${transfer.fromOutletName} menuju ${transfer.toOutletName}?`,
      warningNote: 'Stok di cabang asal akan langsung dipotong dan status berubah menjadi Sedang Dikirim.',
      confirmLabel: 'Kirim Barang Sekarang',
      confirmVariant: 'gradient-tenant',
      iconType: 'SHIP',
      onConfirm: async () => {
        setIsActionLoading(true);
        try {
          await digiStockApi.shipTransfer(transfer.id);
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          fetchTransfers();
          fetchSummary();
          if (selectedTransfer?.id === transfer.id) {
            const updated = await digiStockApi.getTransferById(transfer.id);
            setSelectedTransfer(updated);
          }
          setFeedbackModal({
            isOpen: true,
            type: 'success',
            title: 'Pengiriman Berhasil',
            message: `Barang transfer #${transfer.transferNumber} berhasil dikirim. Saldo stok cabang asal (${transfer.fromOutletName}) telah dipotong.`,
          });
        } catch (err: any) {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          setFeedbackModal({
            isOpen: true,
            type: 'error',
            title: 'Gagal Mengirim Transfer',
            message: err.response?.data?.message || err.message || 'Terjadi kendala saat memproses pengiriman transfer.',
          });
        } finally {
          setIsActionLoading(false);
        }
      },
    });
  };

  const handleOpenReceiveTransferConfirm = (transfer: DigiStockTransfer) => {
    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Penerimaan Barang Fisik',
      description: `Konfirmasi bahwa barang transfer #${transfer.transferNumber} telah sampai dan diterima secara fisik di ${transfer.toOutletName}?`,
      warningNote: 'Stok di cabang tujuan akan otomatis bertambah sesuai kuantitas surat jalan.',
      confirmLabel: 'Konfirmasi Terima & Tambah Stok',
      confirmVariant: 'gradient-tenant',
      iconType: 'RECEIVE',
      onConfirm: async () => {
        setIsActionLoading(true);
        try {
          await digiStockApi.receiveTransfer(transfer.id);
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          setIsTransferDetailOpen(false);
          fetchTransfers();
          fetchSummary();
          fetchStockItems();
          setFeedbackModal({
            isOpen: true,
            type: 'success',
            title: 'Penerimaan Berhasil',
            message: `Barang transfer #${transfer.transferNumber} selesai diterima. Stok di cabang tujuan (${transfer.toOutletName}) telah bertambah.`,
          });
        } catch (err: any) {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          setFeedbackModal({
            isOpen: true,
            type: 'error',
            title: 'Gagal Menerima Transfer',
            message: err.response?.data?.message || err.message || 'Terjadi kendala saat memproses penerimaan transfer.',
          });
        } finally {
          setIsActionLoading(false);
        }
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Handlers: Suppliers & PO
  // ---------------------------------------------------------------------------
  const handleOpenCreatePo = () => {
    setPoOutletId(effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || ''));
    setPoExpectedDate('');
    setPoNotes('');
    setPoLines([{ productId: stockItems[0]?.id || '', orderedQuantity: 10, unitCost: stockItems[0]?.costPrice || 0, unit: 'Pcs' }]);
    setCreatePoError('');
    setIsCreatePoOpen(true);
  };

  const handleCreatePoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatePoError('');

    if (!poSupplierId || !poOutletId) {
      setCreatePoError('Supplier dan Cabang Tujuan wajib dipilih.');
      return;
    }

    const validLines = poLines.filter((l) => l.productId && l.orderedQuantity > 0);
    if (validLines.length === 0) {
      setCreatePoError('Harap masukkan minimal 1 produk dalam Purchase Order.');
      return;
    }

    setIsSubmittingPo(true);
    try {
      await digiStockApi.createPurchaseOrder({
        supplierId: poSupplierId,
        outletId: poOutletId,
        expectedDate: poExpectedDate || undefined,
        notes: poNotes.trim() || undefined,
        items: validLines,
      });
      setIsCreatePoOpen(false);
      fetchPurchaseOrders();
      setFeedbackModal({
        isOpen: true,
        type: 'success',
        title: 'Purchase Order Berhasil Dibuat',
        message: 'Pesanan pembelian pengadaan berhasil dicatat dan menunggu barang dikirim oleh pemasok.',
      });
    } catch (err: any) {
      setCreatePoError(err.response?.data?.message || err.message || 'Gagal membuat Purchase Order.');
    } finally {
      setIsSubmittingPo(false);
    }
  };

  const handleReceivePoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPo) return;
    setIsActionLoading(true);
    try {
      await digiStockApi.receivePurchaseOrder(selectedPo.id, {
        notes: receiveNotes.trim() || undefined,
      });
      setIsReceivePoOpen(false);
      fetchPurchaseOrders();
      fetchSummary();
      fetchStockItems();
      setFeedbackModal({
        isOpen: true,
        type: 'success',
        title: 'Penerimaan PO Berhasil',
        message: `Barang fisik PO #${selectedPo.poNumber} berhasil diterima. Saldo stok cabang ${selectedPo.outletName} telah diperbarui.`,
      });
    } catch (err: any) {
      setFeedbackModal({
        isOpen: true,
        type: 'error',
        title: 'Gagal Memproses Penerimaan PO',
        message: err.response?.data?.message || err.message || 'Terjadi kendala saat memproses penerimaan PO.',
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSupplier(true);
    setSupplierError('');

    try {
      if (supplierForm.id) {
        await digiStockApi.updateSupplier(supplierForm.id, supplierForm);
      } else {
        await digiStockApi.createSupplier(supplierForm);
      }
      setIsSupplierModalOpen(false);
      fetchSuppliers();
    } catch (err: any) {
      setSupplierError(err.response?.data?.message || err.message || 'Gagal menyimpan data pemasok.');
    } finally {
      setIsSavingSupplier(false);
    }
  };

  if (!user) return null;

  const isSubscribed = user.activeModules?.includes('DIGISTOCK');
  const isRoleAllowed =
    user.role === 'OWNER' || user.role === 'ADMIN' || user.role === 'GUDANG' || user.role === 'SUPERADMIN';

  if (!isSubscribed) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-xl">
        <ShieldAlert className="w-12 h-12 text-amber-500 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Modul DigitaStock Belum Diaktifkan</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Toko Anda belum mengaktifkan modul DigitaStock Multi-Cabang & Gudang. Silakan aktifkan modul ini di menu Paket & Langganan.
        </p>
      </div>
    );
  }

  if (!isRoleAllowed) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-xl">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Akses Dibatasi Peran</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Peran akun Anda ({user.role}) tidak memiliki izin mengakses modul manajemen stok & gudang.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Branch Switcher Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-purple-50 via-slate-50 to-indigo-50 dark:from-slate-900 dark:via-slate-900 dark:to-purple-950 p-6 rounded-3xl border border-purple-200 dark:border-purple-500/20 text-slate-900 dark:text-white shadow-sm dark:shadow-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-500/30 text-purple-700 dark:text-purple-300 text-xs font-bold">
            <Warehouse className="w-3.5 h-3.5" /> DigitaStock • WMS & Multi-Branch Inventory
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Manajemen Persediaan & Gudang Cabang
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Kelola stok mandiri per-cabang, mutasi transfer antar-outlet, dan penerimaan pengadaan supplier secara real-time.
          </p>
        </div>

        {/* Live Active Branch Indicator (Single Source of Truth from Navbar) */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-950/60 px-4 py-3 rounded-2xl border border-purple-200 dark:border-purple-500/20 shrink-0 shadow-xs dark:shadow-inner">
          {isAllSelected ? (
            <Building className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <Store className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
          )}
          <div>
            <p className="text-[10px] text-purple-700 dark:text-purple-300 uppercase font-mono font-bold">
              {isAllSelected ? 'Cakupan Inventaris' : 'Cabang Aktif'}
            </p>
            <p className={`font-extrabold text-xs truncate max-w-[200px] ${isAllSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-900 dark:text-white'}`}>
              {currentOutletName}
            </p>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      {(() => {
        const pendingTransfersCount = transfers.filter((t) => t.status === 'PENDING' || t.status === 'IN_TRANSIT').length;

        const stockTabs = [
          {
            key: 'ITEMS' as const,
            label: 'Persediaan Stok Cabang',
            icon: Package,
          },
          {
            key: 'CATEGORIES' as const,
            label: 'Kategori Produk',
            icon: Layers,
            badge: categories.length > 0 ? categories.length : undefined,
          },
          {
            key: 'MODIFIERS' as const,
            label: 'Modifier & Varian',
            icon: SlidersHorizontal,
            badge: modifierGroups.length > 0 ? modifierGroups.length : undefined,
          },
          {
            key: 'TRANSFERS' as const,
            label: 'Transfer Antar Cabang',
            icon: ArrowLeftRight,
            badge: pendingTransfersCount > 0 ? pendingTransfersCount : undefined,
          },
          {
            key: 'PURCHASE_ORDERS' as const,
            label: 'Pemasok & Pengadaan PO',
            icon: Truck,
          },
          {
            key: 'MOVEMENTS' as const,
            label: 'Riwayat Kartu Stok',
            icon: History,
          },
          {
            key: 'ANALYTICS' as const,
            label: 'Analisis Pergerakan & SLA PO',
            icon: TrendingUp,
          },
        ];

        const currentActiveTabObj = stockTabs.find((t) => t.key === activeTab) || stockTabs[0];
        const ActiveTabIcon = currentActiveTabObj.icon;

        return (
          <>
            {/* 1. DESKTOP VIEW (>= 1280px / xl): Tab Navigasi Lengkap Sejajar seperti semula TANPA tombol kotak nyusun */}
            <div className="hidden xl:flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto no-scrollbar w-full max-w-full text-xs font-bold">
              {stockTabs.map((item) => {
                const TabIcon = item.icon;
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key)}
                    className={`px-4 py-2.5 rounded-2xl flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <TabIcon className="w-4 h-4" /> {item.label}
                    {item.badge !== undefined && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 2. MOBILE & TABLET VIEW (< 1280px / xl:hidden):
                Hanya menampilkan tab aktif di sebelah kiri, dan tombol 'kotak nyusun' di sebelah kanan untuk mengganti tab */}
            <div ref={stockMenuDropdownRef} className="relative xl:hidden w-full">
              <div className="flex items-center justify-between p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm w-full gap-2">
                {/* Active Tab Pill (Dapat ditekan langsung untuk membuka pilihan tab) */}
                <button
                  type="button"
                  onClick={() => setIsMobileStockMenuOpen(!isMobileStockMenuOpen)}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-purple-600 text-white shadow-sm min-w-0 text-left transition-all hover:opacity-95 cursor-pointer flex-1"
                >
                  <ActiveTabIcon className="w-4 h-4 shrink-0 text-white" />
                  <span className="text-xs font-bold truncate">{currentActiveTabObj.label}</span>
                  {currentActiveTabObj.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-bold shrink-0">
                      {currentActiveTabObj.badge}
                    </span>
                  )}
                  <span className="text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded-full font-semibold ml-auto shrink-0">
                    Aktif
                  </span>
                </button>

                {/* Kotak Nyusun Button */}
                <button
                  type="button"
                  onClick={() => setIsMobileStockMenuOpen(!isMobileStockMenuOpen)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1 shrink-0 ${
                    isMobileStockMenuOpen
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-purple-600 hover:border-purple-600 shadow-sm'
                  }`}
                  title="Ganti Tab Menu Stok"
                  aria-label="Ganti Tab Menu Stok"
                >
                  <Layers className="w-4 h-4" />
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isMobileStockMenuOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {/* Dropdown Menu when Kotak Nyusun is clicked */}
              {isMobileStockMenuOpen && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-2 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800/80 mb-1">
                    <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-purple-600" /> Pilih Halaman Menu Stok
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {stockTabs.length} Tab
                    </span>
                  </div>
                  {stockTabs.map((item) => {
                    const TabIcon = item.icon;
                    const isActive = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.key);
                          setIsMobileStockMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 font-bold border border-purple-200 dark:border-purple-500/20'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate mr-2">
                          <TabIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-purple-600 dark:text-purple-400' : 'text-slate-500'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge !== undefined && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-bold">
                              {item.badge}
                            </span>
                          )}
                          {isActive && (
                            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/40 px-2 py-0.5 rounded-full">
                              Sedang Aktif
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* ========================================================================= */}
      {/* TAB 1: PERSEDIAAN STOK CABANG */}
      {/* ========================================================================= */}
      {activeTab === 'ITEMS' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              title="Total Item Produk"
              value={summary?.stats.totalItems || 0}
              icon={Boxes}
              iconBgColor="bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20"
              iconTextColor="text-purple-600 dark:text-purple-400"
              subtext="Katalog aktif cabang ini"
            />
            <StatCard
              title="Stok Aman"
              value={summary?.stats.safeStockItems || 0}
              icon={CheckCircle2}
              iconBgColor="bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
              iconTextColor="text-emerald-600 dark:text-emerald-400"
              subtext="Kuantitas di atas batas min"
            />
            <StatCard
              title="Stok Menipis"
              value={summary?.stats.lowStockItems || 0}
              icon={AlertTriangle}
              iconBgColor="bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"
              iconTextColor="text-amber-600 dark:text-amber-400"
              subtext="Perlu re-order / restock"
            />
            <StatCard
              title="Stok Habis"
              value={summary?.stats.outOfStockItems || 0}
              icon={XCircle}
              iconBgColor="bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20"
              iconTextColor="text-rose-600 dark:text-rose-400"
              subtext="Kuantitas fisik = 0"
            />
            <StatCard
              title="Nilai Aset Stok"
              value={formatRupiah(summary?.stats.totalAssetValue || 0)}
              icon={Sparkles}
              iconBgColor="bg-sky-50 text-[#0093E5] border-sky-200 dark:bg-[#0093E5]/10 dark:text-[#0093E5] dark:border-[#0093E5]/20"
              iconTextColor="text-[#0093E5]"
              subtext="Valuasi persediaan cabang"
            />
          </div>

          {/* Action Bar & Filters */}
          <Card className="p-4 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                <Button
                  variant="gradient-tenant"
                  leftIcon={<PackagePlus className="w-4 h-4" />}
                  onClick={() => setIsAddProductModalOpen(true)}
                >
                  + Tambah Produk Baru
                </Button>
                <Button
                  variant="outline"
                  leftIcon={<SlidersHorizontal className="w-4 h-4" />}
                  onClick={() => handleOpenAdjustModal()}
                >
                  Penyesuaian / Stock Opname
                </Button>
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeftRight className="w-4 h-4" />}
                  onClick={handleOpenCreateTransfer}
                >
                  Transfer ke Cabang Lain
                </Button>
                {canImportExcel && (
                  <Button
                    variant="outline"
                    className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                    leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-500" />}
                    onClick={handleOpenImportModal}
                  >
                    Import Excel
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                  leftIcon={<Download className="w-4 h-4 text-emerald-500" />}
                  onClick={handleExportStockExcel}
                  title="Ekspor daftar seluruh produk dan kuantitas stok ke file Excel (.xlsx)"
                >
                  Export Data Excel
                </Button>
                {canImportExcel && (
                  <Button
                    variant="ghost"
                    leftIcon={<Download className="w-4 h-4 text-slate-400" />}
                    onClick={handleDownloadTemplate}
                    title="Unduh format template Excel untuk impor data"
                  >
                    Template Impor
                  </Button>
                )}
                {isOwnerOrAdmin && (
                  <Button
                    variant="outline"
                    className="border-purple-500/40 text-purple-600 dark:text-purple-300 hover:bg-purple-500/10"
                    leftIcon={<Printer className="w-4 h-4 text-purple-500" />}
                    onClick={handleOpenPrintReport}
                    title="Cetak atau simpan Laporan Konsolidasi & Valuasi Stok ke dokumen PDF"
                  >
                    Cetak / Unduh PDF
                  </Button>
                )}
              </div>

              {/* Status Badges Filter */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs">
                {(['ALL', 'AMAN', 'MENIPIS', 'HABIS'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                      statusFilter === st
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {st === 'ALL' ? 'Semua Status' : st}
                  </button>
                ))}
              </div>
            </div>

            {/* Search & Category Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <SearchInput
                  placeholder="Cari nama produk, SKU, atau scan barcode..."
                  value={searchQuery}
                  onChange={(val: any) => setSearchQuery(typeof val === 'string' ? val : val?.target?.value || '')}
                />
              </div>
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'Semua Kategori' },
                  ...categories.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
            </div>
          </Card>

          {/* ===================================================================== */}
          {/* DASHBOARD KONSOLIDASI & DETEKSI STOK MULTI-CABANG (OWNER VIEW) */}
          {/* ===================================================================== */}
          {showConsolidationDashboard && (
            <div className="space-y-6 pt-2">
              {/* Header Banner */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50/50 to-slate-50 dark:from-purple-900/30 dark:via-slate-900/50 dark:to-indigo-950/30 border border-purple-200 dark:border-purple-500/30 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-500/20 dark:text-purple-400 dark:border-purple-500/30 shrink-0">
                    <Building className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                        Dashboard Konsolidasi & Deteksi Stok Multi-Cabang
                      </h2>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30 font-mono">
                        OWNER VIEW
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Monitoring persediaan terpusat, perbandingan stok antar cabang, dan sistem pendeteksi ketimpangan (disparity alert) secara real-time.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <Button
                    variant="outline"
                    leftIcon={<RefreshCw className={`w-4 h-4 ${isLoadingConsolidation ? 'animate-spin' : ''}`} />}
                    onClick={() => fetchConsolidation()}
                    disabled={isLoadingConsolidation}
                  >
                    Segarkan
                  </Button>
                  <Button
                    variant="gradient-tenant"
                    leftIcon={<Printer className="w-4 h-4" />}
                    onClick={handleOpenPrintReport}
                  >
                    Cetak / Unduh Laporan PDF
                  </Button>
                </div>
              </div>

              {/* Branch Summaries Comparison Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Store className="w-4 h-4 text-purple-600 dark:text-purple-400" /> Perbandingan Kesehatan & Valuasi Stok per Cabang ({consolidationData?.outlets.length || outlets.length})
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {(consolidationData?.branchSummaries || []).map((bs) => (
                    <Card
                      key={bs.outletId}
                      className="p-4 space-y-3 overflow-hidden border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-500/40 transition-all shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="font-extrabold text-sm text-slate-900 dark:text-white truncate"
                              title={bs.outletName}
                            >
                              {bs.outletName}
                            </span>
                            {bs.isPrimary && (
                              <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20">
                                Pusat
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                            Kode: {bs.outletCode}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <span
                            className={`inline-flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap border ${
                              bs.healthScore >= 80
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                                : bs.healthScore >= 50
                                ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
                                : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'
                            }`}
                          >
                            {bs.healthScore}% Sehat
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/60">
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Total Fisik</p>
                          <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                            {bs.totalStock.toLocaleString('id-ID')}{' '}
                            <span className="text-[10px] font-normal text-slate-400">unit</span>
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Nilai Aset</p>
                          <p className="text-sm font-black text-[#0093E5] truncate" title={formatRupiah(bs.totalAssetValue)}>
                            {formatRupiah(bs.totalAssetValue)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                        <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
                          <p className="font-bold">{bs.safeCount}</p>
                          <p className="text-[9px] text-slate-500 dark:text-slate-400">Aman</p>
                        </div>
                        <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">
                          <p className="font-bold">{bs.lowStockCount}</p>
                          <p className="text-[9px] text-slate-500 dark:text-slate-400">Menipis</p>
                        </div>
                        <div className="p-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20">
                          <p className="font-bold">{bs.outOfStockCount}</p>
                          <p className="text-[9px] text-slate-500 dark:text-slate-400">Habis</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Disparity Detection Alert Box */}
              {(consolidationData?.matrix.filter((m) => m.hasDisparity).length || 0) > 0 && (
                <Card className="p-4 sm:p-5 border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/15 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300">
                          Deteksi Ketimpangan Stok Antar Cabang ({consolidationData?.matrix.filter((m) => m.hasDisparity).length} SKU Kritis)
                        </h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30 font-bold shrink-0">
                          Perlu Transfer
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-400 mt-0.5">
                        Sistem mendeteksi ada produk yang <strong>stoknya telah habis</strong> di satu cabang, namun <strong>masih tersedia (surplus)</strong> di cabang lainnya. Segera lakukan transfer stok internal agar operasional penjualan cabang tetap lancar.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {consolidationData?.matrix
                      .filter((m) => m.hasDisparity)
                      .slice(0, 4)
                      .map((item) => (
                        <div
                          key={item.productId}
                          className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/20 flex items-center justify-between gap-3 shadow-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {item.name}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">SKU: {item.sku}</p>
                            <div className="mt-1 space-y-0.5 text-[10px]">
                              {item.disparityDetails.map((det, idx) => (
                                <p key={idx} className={idx === 0 ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-emerald-600 dark:text-emerald-400 font-medium'}>
                                  • {det}
                                </p>
                              ))}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="shrink-0 border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 text-xs"
                            onClick={() => handleQuickTransferFromDisparity(item.productId)}
                          >
                            Transfer
                          </Button>
                        </div>
                      ))}
                  </div>
                </Card>
              )}

              {/* Cross-Branch Stock Matrix Table */}
              <Card className="overflow-hidden p-0 space-y-0 border-slate-200 dark:border-slate-800">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Boxes className="w-4 h-4 text-purple-600 dark:text-purple-400" /> Matriks Persediaan Lintas Cabang (Side-by-Side)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Tinjau sebaran stok setiap SKU di seluruh cabang toko secara serentak.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => setDisparityOnlyFilter(!disparityOnlyFilter)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        disparityOnlyFilter
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {disparityOnlyFilter ? 'Hanya Ketimpangan (Aktif)' : 'Filter Ketimpangan'}
                    </button>
                    <div className="w-48 sm:w-64">
                      <SearchInput
                        placeholder="Cari di matriks..."
                        value={consolidationSearch}
                        onChange={(val: any) =>
                          setConsolidationSearch(typeof val === 'string' ? val : val?.target?.value || '')
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead className="bg-slate-50 dark:bg-slate-950/80 text-slate-600 dark:text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Produk & SKU</th>
                        <th className="px-3 py-3">Kategori</th>
                        {(consolidationData?.outlets || []).map((o) => (
                          <th key={o.id} className="px-3 py-3 text-center">
                            <span className="font-bold text-slate-700 dark:text-slate-200 truncate block max-w-[120px]">
                              {o.name}
                            </span>
                            <span className="text-[9px] text-slate-400 font-normal">({o.code})</span>
                          </th>
                        ))}
                        <th className="px-3 py-3 text-right">Total Konsolidasi</th>
                        <th className="px-3 py-3 text-center">Status Distribusi</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {isLoadingConsolidation ? (
                        <tr>
                          <td colSpan={5 + (consolidationData?.outlets.length || 0)} className="py-12 text-center text-slate-400">
                            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-purple-500" />
                            Menyusun matriks persediaan multi-cabang...
                          </td>
                        </tr>
                      ) : (consolidationData?.matrix || [])
                          .filter((item) => {
                            if (disparityOnlyFilter && !item.hasDisparity) return false;
                            if (consolidationSearch.trim()) {
                              const q = consolidationSearch.toLowerCase();
                              return (
                                item.name.toLowerCase().includes(q) ||
                                item.sku.toLowerCase().includes(q) ||
                                item.category.toLowerCase().includes(q)
                              );
                            }
                            return true;
                          })
                          .map((item) => (
                            <tr key={item.productId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                              <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                                <div className="flex items-center gap-2">
                                  <div>
                                    <p className="font-bold truncate max-w-[220px]">{item.name}</p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">SKU: {item.sku}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 text-slate-600 dark:text-slate-400">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-medium">
                                  {item.category}
                                </span>
                              </td>

                              {(consolidationData?.outlets || []).map((o) => {
                                const bStock = item.branchStocks[o.id];
                                const stockVal = bStock?.stock ?? 0;
                                const status = bStock?.status ?? 'HABIS';

                                return (
                                  <td key={o.id} className="px-3 py-3 text-center">
                                    <span
                                      className={`inline-block px-2.5 py-1 rounded-xl font-bold font-mono text-xs border ${
                                        status === 'AMAN'
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                                          : status === 'MENIPIS'
                                          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
                                          : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'
                                      }`}
                                    >
                                      {stockVal} <span className="text-[9px] font-normal opacity-80">{item.unit}</span>
                                    </span>
                                  </td>
                                );
                              })}

                              <td className="px-3 py-3 text-right font-black font-mono text-sm text-slate-900 dark:text-white">
                                {item.totalConsolidatedStock} <span className="text-[10px] font-normal text-slate-400">{item.unit}</span>
                              </td>

                              <td className="px-3 py-3 text-center">
                                {item.hasDisparity ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30 text-[10px] font-bold whitespace-nowrap">
                                    <AlertTriangle className="w-3 h-3" /> Ketimpangan
                                  </span>
                                ) : item.totalConsolidatedStock === 0 ? (
                                  <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 text-[10px] font-bold whitespace-nowrap">
                                    Habis Total
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 text-[10px] font-bold whitespace-nowrap">
                                    Tersedia
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3 text-right">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  leftIcon={<ArrowLeftRight className="w-3.5 h-3.5" />}
                                  onClick={() => handleQuickTransferFromDisparity(item.productId)}
                                  title="Buat transfer stok untuk produk ini"
                                >
                                  Transfer
                                </Button>
                              </td>
                            </tr>
                          ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {/* Stock Table */}
          <Card className="overflow-hidden p-0">
            {isLoadingItems ? (
              <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-purple-500" /> Memuat data persediaan produk cabang...
              </div>
            ) : stockItems.length === 0 ? (
              <EmptyState
                icon={Boxes}
                title="Tidak Ada Produk Ditemukan"
                description="Tidak ada data persediaan produk yang cocok dengan filter cabang atau pencarian saat ini."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3.5">SKU / Kode</th>
                      <th className="p-3.5">Nama Produk</th>
                      <th className="p-3.5">Kategori</th>
                      <th className="p-3.5 text-right">Harga Jual</th>
                      <th className="p-3.5 text-right">Harga Modal (COGS)</th>
                      <th className="p-3.5 text-center">Sisa Stok ({isAllSelected ? 'Total Konsolidasi' : currentOutletName})</th>
                      <th className="p-3.5 text-center">Status</th>
                      <th className="p-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                    {stockItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-3.5 font-mono text-[11px] text-slate-500">{item.sku}</td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2.5">
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.name}
                                width={32}
                                height={32}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                            <div>
                              <p className="font-extrabold text-slate-900 dark:text-white">{item.name}</p>
                              {item.shelfLocation && (
                                <p className="text-[10px] text-slate-400 font-mono">Rak: {item.shelfLocation}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 text-slate-500">{item.category}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatRupiah(item.price)}
                        </td>
                        <td className="p-3.5 text-right font-mono text-slate-500">
                          {formatRupiah(item.costPrice)}
                        </td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`font-mono font-black text-sm px-2.5 py-1 rounded-lg border ${
                              item.stock <= 0
                                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'
                                : item.stock <= item.minStock
                                ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                            }`}
                          >
                            {item.stock} {item.unit}
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          {item.status === 'AMAN' && <Badge variant="success">Aman</Badge>}
                          {item.status === 'MENIPIS' && <Badge variant="warning">Menipis (&le; {item.minStock})</Badge>}
                          {item.status === 'HABIS' && <Badge variant="danger">Habis (0)</Badge>}
                        </td>
                        <td className="p-3.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenAdjustModal(item)}
                          >
                            Opname
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB: KATEGORI PRODUK (FULL CRUD) */}
      {/* ========================================================================= */}
      {activeTab === 'CATEGORIES' && (
        <div className="space-y-6 animate-fadeIn">
          <StockCategoriesTab
            categories={categories}
            isLoading={isLoadingCategories}
            onRefresh={fetchStockCategories}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB: MODIFIER & VARIAN (FULL CRUD) */}
      {/* ========================================================================= */}
      {activeTab === 'MODIFIERS' && (
        <div className="space-y-6 animate-fadeIn">
          <StockModifiersTab
            modifierGroups={modifierGroups}
            isLoading={isLoadingModifiers}
            onRefresh={fetchStockModifiers}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: TRANSFER ANTAR CABANG */}
      {/* ========================================================================= */}
      {activeTab === 'TRANSFERS' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Transfer Summary Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Card className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Total Mutasi</p>
                <p className="text-xl font-black text-slate-900 dark:text-white">{transfers.length}</p>
              </div>
              <ArrowLeftRight className="w-7 h-7 text-purple-500" />
            </Card>

            <Card className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Menunggu Kirim</p>
                <p className="text-xl font-black text-amber-500">
                  {transfers.filter((t) => t.status === 'PENDING').length}
                </p>
              </div>
              <Boxes className="w-7 h-7 text-amber-500" />
            </Card>

            <Card className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Sedang Dalam Pengiriman</p>
                <p className="text-xl font-black text-blue-500">
                  {transfers.filter((t) => t.status === 'IN_TRANSIT').length}
                </p>
              </div>
              <Truck className="w-7 h-7 text-blue-500 animate-pulse" />
            </Card>

            <Card className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Selesai Diterima</p>
                <p className="text-xl font-black text-emerald-500">
                  {transfers.filter((t) => t.status === 'COMPLETED').length}
                </p>
              </div>
              <CheckCircle2 className="w-7 h-7 text-emerald-500" />
            </Card>
          </div>

          {/* Action Bar */}
          <Card className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Button
                variant="gradient-tenant"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={handleOpenCreateTransfer}
              >
                Buat Transfer Stok Baru
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <SearchInput
                placeholder="Cari No. Transfer..."
                value={transferSearch}
                onChange={(val: any) => setTransferSearch(typeof val === 'string' ? val : val?.target?.value || '')}
                className="w-full sm:w-60"
              />
              <Select
                value={transferStatusFilter}
                onChange={(e) => setTransferStatusFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'Semua Status' },
                  { value: 'PENDING', label: 'Draft / Menunggu Kirim' },
                  { value: 'IN_TRANSIT', label: 'Sedang Dikirim' },
                  { value: 'COMPLETED', label: 'Selesai Diterima' },
                  { value: 'CANCELLED', label: 'Dibatalkan' },
                ]}
                className="w-full sm:w-48"
              />
            </div>
          </Card>

          {/* Transfers Table */}
          <Card className="overflow-hidden p-0">
            {isLoadingTransfers ? (
              <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-purple-500" /> Memuat daftar transfer stok...
              </div>
            ) : transfers.length === 0 ? (
              <EmptyState
                icon={ArrowLeftRight}
                title="Belum Ada Riwayat Transfer Antar Cabang"
                description="Anda belum pernah membuat mutasi pengiriman stok antar outlet toko."
                actionLabel="Buat Transfer Stok Baru"
                onAction={handleOpenCreateTransfer}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3.5">No. Transfer</th>
                      <th className="p-3.5">Cabang Asal &rarr; Tujuan</th>
                      <th className="p-3.5 text-center">Item / Total Qty</th>
                      <th className="p-3.5">Pemohon</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Tanggal</th>
                      <th className="p-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                    {transfers.map((trf) => (
                      <tr key={trf.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-3.5 font-mono font-bold text-purple-600 dark:text-purple-400">
                          {trf.transferNumber}
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                            <span>{trf.fromOutletName}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-emerald-500">{trf.toOutletName}</span>
                          </div>
                          {trf.notes && <p className="text-[11px] text-slate-400">{trf.notes}</p>}
                        </td>
                        <td className="p-3.5 text-center font-mono">
                          <span className="font-bold text-slate-900 dark:text-white">{trf.totalItems} Produk</span> (
                          {trf.totalQuantity} Qty)
                        </td>
                        <td className="p-3.5 text-slate-600 dark:text-slate-300">{trf.requestedByName || '-'}</td>
                        <td className="p-3.5">
                          {trf.status === 'PENDING' && <Badge variant="warning">Menunggu Kirim</Badge>}
                          {trf.status === 'IN_TRANSIT' && <Badge variant="info">Sedang Dikirim</Badge>}
                          {trf.status === 'COMPLETED' && <Badge variant="success">Selesai</Badge>}
                          {trf.status === 'CANCELLED' && <Badge variant="danger">Dibatalkan</Badge>}
                        </td>
                        <td className="p-3.5 text-slate-500 text-[11px]">
                          {new Date(trf.createdAt).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="p-3.5 text-right space-x-1.5">
                          {trf.status === 'PENDING' && (
                            <Button
                              size="sm"
                              variant="gradient-tenant"
                              leftIcon={<Send className="w-3.5 h-3.5" />}
                              onClick={() => handleOpenShipTransferConfirm(trf)}
                              isLoading={isActionLoading && confirmModal.isOpen}
                            >
                              Kirim
                            </Button>
                          )}
                          {trf.status === 'IN_TRANSIT' && (
                            <Button
                              size="sm"
                              variant="gradient-tenant"
                              className="bg-emerald-600 hover:bg-emerald-500"
                              leftIcon={<CheckSquare className="w-3.5 h-3.5" />}
                              onClick={() => handleOpenReceiveTransferConfirm(trf)}
                              isLoading={isActionLoading && confirmModal.isOpen}
                            >
                              Terima
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedTransfer(trf);
                              setIsTransferDetailOpen(true);
                            }}
                          >
                            Rincian
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: PEMASOK & PENGADAAN PURCHASE ORDER */}
      {/* ========================================================================= */}
      {activeTab === 'PURCHASE_ORDERS' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Sub Tab Switcher */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPoSubTab('ORDERS')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  poSubTab === 'ORDERS'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                📦 Daftar Purchase Orders (PO)
              </button>
              <button
                onClick={() => setPoSubTab('SUPPLIERS')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  poSubTab === 'SUPPLIERS'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                🏢 Direktori Pemasok (Suppliers)
              </button>
            </div>

            {poSubTab === 'ORDERS' ? (
              <Button
                variant="gradient-tenant"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={handleOpenCreatePo}
              >
                Buat Purchase Order Baru
              </Button>
            ) : (
              <Button
                variant="gradient-tenant"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => {
                  setSupplierForm({
                    id: '',
                    name: '',
                    contactPerson: '',
                    phoneNumber: '',
                    email: '',
                    address: '',
                    category: 'Bahan Baku',
                    paymentTerms: 'COD',
                  });
                  setSupplierError('');
                  setIsSupplierModalOpen(true);
                }}
              >
                Tambah Pemasok Baru
              </Button>
            )}
          </div>

          {/* Sub View 1: PO List */}
          {poSubTab === 'ORDERS' && (
            <Card className="overflow-hidden p-0 space-y-4">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <SearchInput
                  placeholder="Cari No. PO atau nama supplier..."
                  value={poSearch}
                  onChange={(val: any) => setPoSearch(typeof val === 'string' ? val : val?.target?.value || '')}
                  className="w-full sm:w-72"
                />
                <Select
                  value={poStatusFilter}
                  onChange={(e) => setPoStatusFilter(e.target.value)}
                  options={[
                    { value: 'ALL', label: 'Semua Status PO' },
                    { value: 'ORDERED', label: 'Dipesan (Menunggu Barang Datang)' },
                    { value: 'RECEIVED', label: 'Barang Selesai Diterima' },
                    { value: 'CANCELLED', label: 'Dibatalkan' },
                  ]}
                  className="w-full sm:w-60"
                />
              </div>

              {isLoadingPO ? (
                <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-purple-500" /> Memuat Purchase Orders...
                </div>
              ) : purchaseOrders.length === 0 ? (
                <EmptyState
                  icon={Truck}
                  title="Belum Ada Purchase Order"
                  description="Buat pesanan pembelian ke pemasok untuk mencatat pengadaan stok masuk cabang secara rapi."
                  actionLabel="Buat PO Baru"
                  onAction={handleOpenCreatePo}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="p-3.5">No. PO</th>
                        <th className="p-3.5">Supplier / Pemasok</th>
                        <th className="p-3.5">Cabang Penerima</th>
                        <th className="p-3.5 text-right">Total Biaya</th>
                        <th className="p-3.5">Tanggal Pesan</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                      {purchaseOrders.map((po) => (
                        <tr key={po.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-purple-600 dark:text-purple-400">
                            {po.poNumber}
                          </td>
                          <td className="p-3.5 font-bold text-slate-900 dark:text-white">{po.supplierName}</td>
                          <td className="p-3.5 text-emerald-500 font-bold">{po.outletName}</td>
                          <td className="p-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                            {formatRupiah(Number(po.totalAmount || 0))}
                          </td>
                          <td className="p-3.5 text-slate-500 text-[11px]">
                            {po.orderDate ? new Date(po.orderDate).toLocaleDateString('id-ID') : '-'}
                          </td>
                          <td className="p-3.5">
                            {po.status === 'ORDERED' && <Badge variant="warning">Menunggu Barang Datang</Badge>}
                            {po.status === 'RECEIVED' && <Badge variant="success">Selesai Diterima</Badge>}
                            {po.status === 'CANCELLED' && <Badge variant="danger">Dibatalkan</Badge>}
                          </td>
                          <td className="p-3.5 text-right space-x-1.5">
                            {po.status === 'ORDERED' && (
                              <Button
                                size="sm"
                                variant="gradient-tenant"
                                className="bg-emerald-600 hover:bg-emerald-500"
                                leftIcon={<CheckSquare className="w-3.5 h-3.5" />}
                                onClick={() => {
                                  setSelectedPo(po);
                                  setReceiveNotes('');
                                  setIsReceivePoOpen(true);
                                }}
                              >
                                Terima Barang Masuk
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* Sub View 2: Suppliers Directory */}
          {poSubTab === 'SUPPLIERS' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {suppliers.map((sup) => (
                <Card key={sup.id} className="p-5 space-y-3 relative hover:border-purple-500/40 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-[10px] text-purple-400 font-bold bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                        {sup.code}
                      </span>
                      <h4 className="font-extrabold text-base text-slate-900 dark:text-white mt-1.5">{sup.name}</h4>
                      <p className="text-[11px] text-slate-400">{sup.category}</p>
                    </div>
                    <Badge variant={sup.isActive ? 'success' : 'danger'}>
                      {sup.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="flex items-center gap-2">
                      <span className="text-slate-400">Kontak:</span> {sup.contactPerson || '-'}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> {sup.phoneNumber || '-'}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {sup.address || '-'}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 pt-1">
                      Termin: <strong className="text-purple-400">{sup.paymentTerms}</strong>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setSupplierForm({
                          id: sup.id,
                          name: sup.name,
                          contactPerson: sup.contactPerson || '',
                          phoneNumber: sup.phoneNumber || '',
                          email: sup.email || '',
                          address: sup.address || '',
                          category: sup.category || 'Bahan Baku',
                          paymentTerms: sup.paymentTerms || 'COD',
                        });
                        setSupplierError('');
                        setIsSupplierModalOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: KARTU STOK & RIWAYAT MUTASI */}
      {/* ========================================================================= */}
      {activeTab === 'MOVEMENTS' && (
        <div className="space-y-6 animate-fadeIn">
          <Card className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-purple-500" />
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Buku Log Mutasi Kartu Stok ({activeOutlet?.name || 'Semua Cabang'})
              </h3>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Select
                value={movementTypeFilter}
                onChange={(e) => setMovementTypeFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'Semua Tipe Mutasi' },
                  { value: 'IN', label: '🟢 Masuk (IN)' },
                  { value: 'OUT', label: '🔴 Keluar (OUT)' },
                  { value: 'ADJUSTMENT', label: '🟡 Penyesuaian Opname' },
                ]}
                className="w-full sm:w-48"
              />
              <Select
                value={movementReasonFilter}
                onChange={(e) => setMovementReasonFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'Semua Alasan' },
                  { value: 'POS_SALE', label: 'Penjualan POS' },
                  { value: 'RESTOCK', label: 'Restock Fisik / PO' },
                  { value: 'TRANSFER_IN', label: 'Transfer Masuk dari Cabang' },
                  { value: 'TRANSFER_OUT', label: 'Transfer Keluar ke Cabang' },
                  { value: 'DAMAGE_SPOILED', label: 'Barang Rusak / Kadaluarsa' },
                  { value: 'MANUAL_ADJUSTMENT', label: 'Koreksi Fisik Manual' },
                  { value: 'POS_VOID_RESTORE', label: 'Pengembalian Void POS' },
                ]}
                className="w-full sm:w-56"
              />
            </div>
          </Card>

          <Card className="overflow-hidden p-0">
            {isLoadingMovements ? (
              <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-purple-500" /> Memuat kartu stok...
              </div>
            ) : movements.length === 0 ? (
              <EmptyState
                icon={History}
                title="Belum Ada Riwayat Mutasi Stok"
                description="Mutasi akan otomatis tercatat setiap ada penjualan kasir, restock, transfer cabang, atau penerimaan PO."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3.5">Waktu</th>
                      <th className="p-3.5">Produk</th>
                      <th className="p-3.5 text-center">Tipe</th>
                      <th className="p-3.5 text-center">Qty Mutasi</th>
                      <th className="p-3.5 text-center">Saldo (Lama &rarr; Baru)</th>
                      <th className="p-3.5">Alasan / Keterangan</th>
                      <th className="p-3.5">Petugas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                    {movements.map((mov) => (
                      <tr key={mov.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-3.5 text-slate-500 text-[11px] font-mono whitespace-nowrap">
                          {new Date(mov.createdAt).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="p-3.5">
                          <p className="font-extrabold text-slate-900 dark:text-white">{mov.productName}</p>
                          {mov.sku && <p className="text-[10px] text-slate-400 font-mono">{mov.sku}</p>}
                        </td>
                        <td className="p-3.5 text-center">
                          {mov.type === 'IN' && <Badge variant="success">Masuk (IN)</Badge>}
                          {mov.type === 'OUT' && <Badge variant="danger">Keluar (OUT)</Badge>}
                          {mov.type === 'ADJUSTMENT' && <Badge variant="warning">Opname</Badge>}
                        </td>
                        <td className="p-3.5 text-center font-mono font-black text-sm">
                          <span
                            className={mov.type === 'IN' ? 'text-emerald-500' : mov.type === 'OUT' ? 'text-rose-500' : 'text-amber-500'}
                          >
                            {mov.type === 'IN' ? '+' : mov.type === 'OUT' ? '-' : ''}
                            {mov.quantity}
                          </span>
                        </td>
                        <td className="p-3.5 text-center font-mono text-[11px]">
                          <span className="text-slate-400">{mov.previousStock}</span> &rarr;{' '}
                          <span className="font-bold text-slate-900 dark:text-white">{mov.currentStock}</span>
                        </td>
                        <td className="p-3.5">
                          <p className="text-slate-800 dark:text-slate-200 font-medium">{mov.notes || mov.reason}</p>
                          {mov.referenceId && (
                            <p className="text-[10px] text-purple-400 font-mono">Ref: {mov.referenceId}</p>
                          )}
                        </td>
                        <td className="p-3.5 text-slate-500 text-[11px]">{mov.createdByName || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: ANALISIS PERGERAKAN STOK & SLA PENGADAAN (PO) */}
      {/* ========================================================================= */}
      {activeTab === 'ANALYTICS' && (
        <StockAnalyticsView
          effectiveOutletId={effectiveOutletId}
          currentOutletName={currentOutletName}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL: TAMBAH PRODUK BARU MANDIRI */}
      {/* ========================================================================= */}
      <StockAddProductModal
        isOpen={isAddProductModalOpen}
        onClose={() => setIsAddProductModalOpen(false)}
        categories={categories}
        modifierGroups={modifierGroups}
        outlets={outlets}
        defaultOutletId={effectiveOutletId !== 'ALL' ? effectiveOutletId : outlets[0]?.id}
        onSuccess={() => {
          fetchStockItems();
          fetchSummary();
        }}
        onOpenAddCategory={() => {
          setIsAddProductModalOpen(false);
          setActiveTab('CATEGORIES');
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL: STOCK OPNAME & ADJUSTMENT */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-purple-500" /> Stock Opname & Penyesuaian Fisik Cabang
          </span>
        }
        size="lg"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          {adjustError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {adjustError}
            </div>
          )}

          <Select
            label="Cabang / Outlet Penyesuaian"
            value={adjustOutletId}
            onChange={(e) => setAdjustOutletId(e.target.value)}
            options={outlets.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
          />

          <Select
            label="Pilih Produk"
            value={selectedProduct?.id || ''}
            onChange={(e) => {
              const found = stockItems.find((p) => p.id === e.target.value);
              setSelectedProduct(found || null);
            }}
            options={stockItems.map((p) => ({
              value: p.id,
              label: `${p.name} (${p.sku}) - Sisa Stok: ${p.stock} ${p.unit}`,
            }))}
          />

          <Select
            label="Jenis Penyesuaian"
            value={adjustType}
            onChange={(e) => setAdjustType(e.target.value as any)}
            options={[
              { value: 'RESTOCK', label: '🟢 Tambah Stok Masuk (Restock Fisik)' },
              { value: 'DAMAGE_SPOILED', label: '🔴 Kurang Stok (Barang Rusak / Kadaluarsa)' },
              { value: 'MANUAL_ADJUSTMENT', label: '🟡 Koreksi Hitung Fisik (Set Nilai Baru)' },
            ]}
          />

          <Input
            label={adjustType === 'MANUAL_ADJUSTMENT' ? 'Jumlah Total Stok Fisik Baru' : 'Jumlah Kuantitas Penyesuaian'}
            type="number"
            min={0}
            required
            placeholder="Contoh: 10"
            value={adjustQty}
            onChange={(e) => setAdjustQty(e.target.value === '' ? '' : Number(e.target.value))}
          />

          <Textarea
            label="Catatan / Alasan Opname"
            placeholder="Contoh: Restock penerimaan dari gudang utama / temuan opname bulanan..."
            value={adjustNotes}
            onChange={(e) => setAdjustNotes(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setIsAdjustModalOpen(false)}>
              Batal
            </Button>
            <Button variant="gradient-tenant" type="submit" isLoading={isSubmittingAdjust}>
              Simpan Penyesuaian
            </Button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: BUAT TRANSFER STOK ANTAR CABANG */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isCreateTransferOpen}
        onClose={() => setIsCreateTransferOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-purple-500" /> Buat Transfer Stok Antar Cabang
          </span>
        }
        size="2xl"
      >
        <form onSubmit={handleCreateTransferSubmit} className="space-y-4">
          {createTransferError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {createTransferError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Cabang Asal (Pengirim)"
              value={transferFromOutlet}
              onChange={(e) => {
                setTransferFromOutlet(e.target.value);
                setTransferLines([{ productId: '', quantity: 1, notes: '' }]);
              }}
              options={outlets.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
            />
            <Select
              label="Cabang Tujuan (Penerima)"
              value={transferToOutlet}
              onChange={(e) => setTransferToOutlet(e.target.value)}
              options={outlets.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
            />
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Daftar Produk yang Dikirim</label>
              <Button size="sm" variant="outline" type="button" onClick={handleAddTransferLine} leftIcon={<Plus className="w-3.5 h-3.5" />}>
                Tambah Produk
              </Button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {transferLines.map((line, idx) => {
                const availableItems = transferSourceItems.length > 0 ? transferSourceItems : stockItems;
                const selectedItem = availableItems.find((p) => p.id === line.productId);
                const availableStock = selectedItem ? Math.max(0, Number(selectedItem.stock || 0)) : 0;
                const isExceeded = line.quantity > availableStock;
                const isOutOfStock = availableStock <= 0;

                return (
                  <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <select
                          value={line.productId}
                          disabled={isLoadingTransferItems}
                          onChange={(e) => {
                            const updated = [...transferLines];
                            updated[idx].productId = e.target.value;
                            setTransferLines(updated);
                          }}
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-900 dark:text-white disabled:opacity-60"
                        >
                          {isLoadingTransferItems ? (
                            <option value="">Memuat produk cabang...</option>
                          ) : availableItems.length === 0 ? (
                            <option value="">Belum ada stok produk di cabang ini</option>
                          ) : (
                            availableItems.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.sku}) - Sisa: {p.stock} {p.unit}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                      <div className="w-24">
                        <input
                          type="number"
                          min={1}
                          max={availableStock}
                          required
                          placeholder="Qty"
                          value={line.quantity}
                          onChange={(e) => {
                            const updated = [...transferLines];
                            updated[idx].quantity = Number(e.target.value);
                            setTransferLines(updated);
                          }}
                          className={`w-full px-3 py-2 bg-white dark:bg-slate-900 rounded-lg text-xs font-mono font-bold text-slate-900 dark:text-white text-center border transition-colors ${
                            isExceeded || isOutOfStock
                              ? 'border-rose-500 bg-rose-500/10 text-rose-600 focus:ring-rose-500'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        />
                      </div>
                      {transferLines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTransferLine(idx)}
                          className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer shrink-0"
                          title="Hapus Baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {/* Helper Badge & Availability Info */}
                    <div className="flex items-center justify-between text-[11px] px-1 font-mono">
                      <span className="text-slate-500">
                        {selectedItem ? (
                          <>Sisa Cabang Pengirim: <strong className={isOutOfStock ? 'text-rose-500' : 'text-slate-900 dark:text-white'}>{availableStock} {selectedItem.unit || 'Pcs'}</strong></>
                        ) : (
                          'Pilih produk transfer'
                        )}
                      </span>
                      {isOutOfStock ? (
                        <span className="text-rose-500 font-bold">Stok Cabang Habis (0)</span>
                      ) : isExceeded ? (
                        <span className="text-rose-500 font-bold">Melebihi Stok! Maks: {availableStock}</span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Tersedia Aman</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Textarea
            label="Catatan Pengiriman Transfer"
            placeholder="Contoh: Pengiriman menggunakan kurir internal / restock mendesak cabang..."
            value={transferNotes}
            onChange={(e) => setTransferNotes(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setIsCreateTransferOpen(false)}>
              Batal
            </Button>
            <Button variant="gradient-tenant" type="submit" isLoading={isSubmittingTransfer}>
              Ajukan & Simpan Transfer
            </Button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: RINCIAN TRANSFER / SURAT JALAN */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isTransferDetailOpen}
        onClose={() => setIsTransferDetailOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-500" /> Bukti Mutasi & Surat Jalan Transfer
          </span>
        }
        size="lg"
      >
        {selectedTransfer && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono">No. Dokumen:</span>
                <span className="font-mono font-black text-sm text-purple-500">{selectedTransfer.transferNumber}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Rute Pengiriman:</span>
                <span className="font-bold text-xs text-slate-900 dark:text-white">
                  {selectedTransfer.fromOutletName} &rarr; {selectedTransfer.toOutletName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Status Mutasi:</span>
                <Badge variant={selectedTransfer.status === 'COMPLETED' ? 'success' : selectedTransfer.status === 'IN_TRANSIT' ? 'info' : 'warning'}>
                  {selectedTransfer.status}
                </Badge>
              </div>
              {selectedTransfer.notes && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <strong>Keterangan:</strong> {selectedTransfer.notes}
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-900 text-slate-500 font-bold text-[10px] uppercase">
                  <tr>
                    <th className="p-3">Nama Produk</th>
                    <th className="p-3">SKU</th>
                    <th className="p-3 text-center">Kuantitas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedTransfer.items?.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-extrabold text-slate-900 dark:text-white">{item.productName}</td>
                      <td className="p-3 font-mono text-slate-500">{item.sku || '-'}</td>
                      <td className="p-3 text-center font-mono font-black text-purple-500">
                        {item.quantity} {item.unit || 'Pcs'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              {selectedTransfer.status === 'PENDING' && (
                <Button
                  variant="gradient-tenant"
                  leftIcon={<Send className="w-4 h-4" />}
                  onClick={() => handleOpenShipTransferConfirm(selectedTransfer)}
                  isLoading={isActionLoading && confirmModal.isOpen}
                >
                  Kirim Barang Sekarang
                </Button>
              )}
              {selectedTransfer.status === 'IN_TRANSIT' && (
                <Button
                  variant="gradient-tenant"
                  className="bg-emerald-600 hover:bg-emerald-500"
                  leftIcon={<CheckSquare className="w-4 h-4" />}
                  onClick={() => handleOpenReceiveTransferConfirm(selectedTransfer)}
                  isLoading={isActionLoading && confirmModal.isOpen}
                >
                  Konfirmasi Terima Barang
                </Button>
              )}
              <Button variant="outline" onClick={() => setIsTransferDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: BUAT PURCHASE ORDER KE SUPPLIER */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isCreatePoOpen}
        onClose={() => setIsCreatePoOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-purple-500" /> Buat Purchase Order (PO) ke Supplier
          </span>
        }
        size="2xl"
      >
        <form onSubmit={handleCreatePoSubmit} className="space-y-4">
          {createPoError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {createPoError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Pilih Pemasok / Supplier"
              value={poSupplierId}
              onChange={(e) => setPoSupplierId(e.target.value)}
              options={suppliers.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` }))}
            />
            <Select
              label="Cabang Penerima Barang"
              value={poOutletId}
              onChange={(e) => setPoOutletId(e.target.value)}
              options={outlets.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Perkiraan Tanggal Tiba (Opsional)"
              type="date"
              value={poExpectedDate}
              onChange={(e) => setPoExpectedDate(e.target.value)}
            />
            <Input
              label="Catatan Pengadaan"
              placeholder="Contoh: Stok bahan baku menjelang weekend..."
              value={poNotes}
              onChange={(e) => setPoNotes(e.target.value)}
            />
          </div>

          {/* PO Items Lines */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Rincian Item & Harga Beli</label>
              <Button
                size="sm"
                variant="outline"
                type="button"
                onClick={() =>
                  setPoLines([
                    ...poLines,
                    { productId: stockItems[0]?.id || '', orderedQuantity: 10, unitCost: 0, unit: 'Pcs' },
                  ])
                }
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Tambah Item
              </Button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {poLines.map((line, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex-1">
                    <select
                      value={line.productId}
                      onChange={(e) => {
                        const found = stockItems.find((p) => p.id === e.target.value);
                        const updated = [...poLines];
                        updated[idx].productId = e.target.value;
                        if (found && found.costPrice) {
                          updated[idx].unitCost = Number(found.costPrice);
                        }
                        setPoLines(updated);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-900 dark:text-white"
                    >
                      {stockItems.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-24">
                    <input
                      type="number"
                      min={1}
                      required
                      placeholder="Qty"
                      value={line.orderedQuantity}
                      onChange={(e) => {
                        const updated = [...poLines];
                        updated[idx].orderedQuantity = Number(e.target.value);
                        setPoLines(updated);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono font-bold text-slate-900 dark:text-white text-center"
                    />
                  </div>
                  <div className="w-32">
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder="Harga Beli"
                      value={line.unitCost}
                      onChange={(e) => {
                        const updated = [...poLines];
                        updated[idx].unitCost = Number(e.target.value);
                        setPoLines(updated);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono font-bold text-slate-900 dark:text-white text-right"
                    />
                  </div>
                  {poLines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setPoLines(poLines.filter((_, i) => i !== idx))}
                      className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setIsCreatePoOpen(false)}>
              Batal
            </Button>
            <Button variant="gradient-tenant" type="submit" isLoading={isSubmittingPo}>
              Terbitkan Purchase Order
            </Button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: TERIMA BARANG MASUK DARI PO */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isReceivePoOpen}
        onClose={() => setIsReceivePoOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-emerald-500" /> Penerimaan Barang Masuk (Receive PO)
          </span>
        }
        size="lg"
      >
        {selectedPo && (
          <form onSubmit={handleReceivePoSubmit} className="space-y-4">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
              <p className="font-extrabold text-slate-900 dark:text-white flex items-center justify-between">
                <span>Dokumen PO: {selectedPo.poNumber}</span>
                <span className="text-emerald-500 font-mono font-black">{selectedPo.outletName}</span>
              </p>
              <p>Supplier: <strong>{selectedPo.supplierName}</strong></p>
              <p className="text-[11px] text-slate-400">
                Mengonfirmasi penerimaan barang akan <strong>langsung menambah saldo stok cabang {selectedPo.outletName}</strong> dan mencatat jurnal kartu stok.
              </p>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-900 text-slate-500 font-bold text-[10px] uppercase">
                  <tr>
                    <th className="p-3">Nama Produk</th>
                    <th className="p-3 text-center">Jumlah Dipesan</th>
                    <th className="p-3 text-right">Harga Modal (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedPo.items?.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-extrabold text-slate-900 dark:text-white">{item.productName}</td>
                      <td className="p-3 text-center font-mono font-black text-emerald-500">
                        +{item.orderedQuantity} {item.unit || 'Pcs'}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-500">
                        {formatRupiah(item.unitCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Textarea
              label="Catatan Penerimaan / No. Resi Pengiriman"
              placeholder="Contoh: Barang diterima dalam kondisi baik oleh staf gudang..."
              value={receiveNotes}
              onChange={(e) => setReceiveNotes(e.target.value)}
            />

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => setIsReceivePoOpen(false)}>
                Batal
              </Button>
              <Button
                variant="gradient-tenant"
                className="bg-emerald-600 hover:bg-emerald-500"
                type="submit"
                isLoading={isActionLoading}
              >
                Konfirmasi Terima & Tambah Stok
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: TAMBAH / EDIT SUPPLIER */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Building className="w-5 h-5 text-purple-500" />
            {supplierForm.id ? 'Edit Data Pemasok' : 'Tambah Pemasok Baru'}
          </span>
        }
        size="md"
      >
        <form onSubmit={handleSaveSupplier} className="space-y-4">
          {supplierError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {supplierError}
            </div>
          )}

          <Input
            label="Nama Perusahaan / Supplier"
            required
            placeholder="PT Sumber Makmur Sejahtera"
            value={supplierForm.name}
            onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nama Kontak Person"
              placeholder="Budi Santoso"
              value={supplierForm.contactPerson}
              onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })}
            />
            <Input
              label="Nomor Telepon / WhatsApp"
              placeholder="081234567890"
              value={supplierForm.phoneNumber}
              onChange={(e) => setSupplierForm({ ...supplierForm, phoneNumber: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Kategori Pasokan"
              value={supplierForm.category}
              onChange={(e) => setSupplierForm({ ...supplierForm, category: e.target.value })}
              options={[
                { value: 'Bahan Baku', label: 'Bahan Baku (Raw Materials)' },
                { value: 'Kemasan & Packaging', label: 'Kemasan & Packaging' },
                { value: 'Peralatan & Aset', label: 'Peralatan & Aset' },
                { value: 'Barang Jadi', label: 'Barang Jadi' },
              ]}
            />
            <Select
              label="Termin Pembayaran"
              value={supplierForm.paymentTerms}
              onChange={(e) => setSupplierForm({ ...supplierForm, paymentTerms: e.target.value })}
              options={[
                { value: 'COD', label: 'Cash on Delivery (COD)' },
                { value: 'NET 7', label: 'Tempo 7 Hari (NET 7)' },
                { value: 'NET 14', label: 'Tempo 14 Hari (NET 14)' },
                { value: 'NET 30', label: 'Tempo 30 Hari (NET 30)' },
              ]}
            />
          </div>

          <Textarea
            label="Alamat Gudang Pemasok"
            placeholder="Jl. Industri Raya No. 45, Jakarta Barat"
            value={supplierForm.address}
            onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setIsSupplierModalOpen(false)}>
              Batal
            </Button>
            <Button variant="gradient-tenant" type="submit" isLoading={isSavingSupplier}>
              Simpan Pemasok
            </Button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: KONFIRMASI AKSI PENGIRIMAN & PENERIMAAN TRANSFER */}
      {/* ========================================================================= */}
      <Modal
        isOpen={confirmModal.isOpen}
        onClose={() => !isActionLoading && setConfirmModal({ ...confirmModal, isOpen: false })}
        title={
          <span className="flex items-center gap-2">
            {confirmModal.iconType === 'RECEIVE' ? (
              <CheckSquare className="w-5 h-5 text-emerald-500" />
            ) : (
              <Send className="w-5 h-5 text-purple-500" />
            )}
            {confirmModal.title}
          </span>
        }
        size="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-slate-800 dark:text-slate-200 text-xs space-y-2">
            <p className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
              {confirmModal.description}
            </p>
            {confirmModal.warningNote && (
              <div className="flex items-start gap-2 pt-2 border-t border-purple-500/20 text-purple-700 dark:text-purple-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{confirmModal.warningNote}</p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isActionLoading}
              onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}
            >
              Batal
            </Button>
            <Button
              variant={confirmModal.confirmVariant}
              size="sm"
              isLoading={isActionLoading}
              onClick={() => confirmModal.onConfirm()}
              className={confirmModal.iconType === 'RECEIVE' ? 'bg-emerald-600 hover:bg-emerald-500' : ''}
            >
              {confirmModal.confirmLabel}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: FEEDBACK HASIL AKSI (SUKSES / ERROR) */}
      {/* ========================================================================= */}
      <Modal
        isOpen={feedbackModal.isOpen}
        onClose={() => setFeedbackModal({ ...feedbackModal, isOpen: false })}
        title={
          <span className="flex items-center gap-2">
            {feedbackModal.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-500" />
            )}
            {feedbackModal.title}
          </span>
        }
        size="sm"
      >
        <div className="space-y-4">
          <div
            className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
              feedbackModal.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300'
            }`}
          >
            <p className="text-xs leading-relaxed font-medium">{feedbackModal.message}</p>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button
              variant={feedbackModal.type === 'success' ? 'gradient-tenant' : 'outline'}
              size="sm"
              onClick={() => setFeedbackModal({ ...feedbackModal, isOpen: false })}
            >
              Tutup
            </Button>
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: IMPORT DATA INVENTARIS DARI EXCEL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
            Import Data Stok & Produk dari Excel
          </span>
        }
        maxWidth="max-w-5xl"
      >
        <div className="space-y-4">
          {/* Target Branch and Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cabang Tujuan Impor <span className="text-rose-500">*</span>
              </label>
              <Select
                value={importOutletId}
                onChange={(e) => setImportOutletId(e.target.value)}
                options={outlets.map((o) => ({
                  value: o.id,
                  label: `${o.name} (${o.code || 'Cabang'})`,
                }))}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Metode Impor Data
              </label>
              <Select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as any)}
                options={[
                  { value: 'UPSERT', label: 'Update Stok jika SKU Ada, Buat jika Baru (Default)' },
                  { value: 'CREATE_ONLY', label: 'Hanya Tambah Baru (Lewati jika SKU Ada)' },
                ]}
              />
            </div>
          </div>

          {/* Template Download Alert */}
          <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
              <p className="text-slate-700 dark:text-slate-300">
                Gunakan template resmi agar header kolom terbaca akurat oleh sistem.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 border-purple-300 dark:border-purple-500/30 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-500/15"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={handleDownloadTemplate}
            >
              Unduh Template (.xlsx)
            </Button>
          </div>

          {/* Upload Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              isDraggingExcel
                ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 scale-[1.01] shadow-lg shadow-emerald-500/10'
                : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500/50 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-emerald-500/5'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              className="hidden"
              onChange={handleFileUpload}
            />
            <div className="flex flex-col items-center justify-center space-y-2">
              <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-500">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {importFile ? importFile.name : 'Klik untuk memilih file Excel atau seret ke sini'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Format didukung: .xlsx, .xls, .csv (Maks. 5 MB)
                </p>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {importError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <p>{importError}</p>
            </div>
          )}

          {/* Parsing Loading */}
          {isParsingExcel && (
            <div className="py-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-emerald-500" />
              Membaca dan memvalidasi baris Excel...
            </div>
          )}

          {/* Preview Parsed Rows */}
          {parsedRows.length > 0 && !isParsingExcel && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Pratinjau Hasil Pembacaan Data ({parsedRows.length} Baris)
                </span>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 font-bold text-[10px]">
                    {parsedRows.filter((r) => r.isValid).length} Valid
                  </span>
                  {parsedRows.filter((r) => !r.isValid).length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 font-bold text-[10px]">
                      {parsedRows.filter((r) => !r.isValid).length} Error
                    </span>
                  )}
                </div>
              </div>

              {/* Scrollable Container with horizontal and vertical scroll */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-2xs">
                <div className="max-h-56 overflow-x-auto overflow-y-auto overscroll-contain">
                  <table className="w-full text-left text-xs min-w-[950px] divide-y divide-slate-100 dark:divide-slate-800">
                    <thead className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-400 text-[10px] font-mono uppercase tracking-wider sticky top-0 z-10 shadow-2xs">
                      <tr>
                        <th className="px-3 py-2.5 whitespace-nowrap bg-slate-100 dark:bg-slate-800">Status</th>
                        <th className="px-3 py-2.5 whitespace-nowrap bg-slate-100 dark:bg-slate-800">SKU</th>
                        <th className="px-3 py-2.5 whitespace-nowrap bg-slate-100 dark:bg-slate-800">Nama Produk</th>
                        <th className="px-3 py-2.5 whitespace-nowrap bg-slate-100 dark:bg-slate-800">Kategori</th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap bg-slate-100 dark:bg-slate-800">Stok Awal</th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap bg-slate-100 dark:bg-slate-800">Min. Stok</th>
                        <th className="px-3 py-2.5 text-center whitespace-nowrap bg-slate-100 dark:bg-slate-800">Satuan</th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap bg-slate-100 dark:bg-slate-800">Harga Jual</th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap bg-slate-100 dark:bg-slate-800">Harga Modal (HPP)</th>
                        <th className="px-3 py-2.5 whitespace-nowrap bg-slate-100 dark:bg-slate-800">Lokasi Rak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                      {parsedRows.slice(0, 100).map((row, idx) => (
                        <tr
                          key={idx}
                          className={
                            row.isValid
                              ? 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors'
                              : 'bg-rose-50/50 dark:bg-rose-950/20 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors'
                          }
                        >
                          <td className="px-3 py-2 whitespace-nowrap">
                            {row.isValid ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20">
                                ✓ Siap
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] text-rose-700 dark:text-rose-400 font-bold bg-rose-50 dark:bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-500/20"
                                title={row.errorNote}
                              >
                                ✗ {row.errorNote}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {row.sku || <span className="text-slate-400 italic">Otomatis</span>}
                          </td>
                          <td className="px-3 py-2 font-bold text-slate-900 dark:text-white max-w-[200px] truncate" title={row.name}>
                            {row.name}
                          </td>
                          <td className="px-3 py-2 text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                            {row.category ? (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px]">
                                {row.category}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                            {row.stock}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {row.minStock ?? 5}
                          </td>
                          <td className="px-3 py-2 text-center text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                            {row.unit || 'Pcs'}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300 font-mono text-[11px] whitespace-nowrap">
                            {formatRupiah(row.price || 0)}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap">
                            {formatRupiah(row.costPrice || 0)}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap font-mono text-[11px]">
                            {row.shelfLocation ? (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/20 font-bold">
                                {row.shelfLocation}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 italic flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1">
                <span>* Geser tabel ke kanan/kiri untuk memeriksa seluruh kolom data Excel (termasuk Min. Stok, Satuan & Lokasi Rak).</span>
                {parsedRows.length > 100 && <span>Menampilkan 100 baris pertama dari total {parsedRows.length} baris</span>}
              </p>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isSubmittingImport}
              onClick={() => setIsImportModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              variant="gradient-tenant"
              size="sm"
              isLoading={isSubmittingImport}
              disabled={parsedRows.filter((r) => r.isValid).length === 0}
              onClick={handleExecuteImport}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              Eksekusi Impor ({parsedRows.filter((r) => r.isValid).length} Produk)
            </Button>
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: PRATINJAU & CETAK LAPORAN PDF KONSOLIDASI STOK (A4 EXECUTIVE) */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isPrintReportModalOpen}
        onClose={() => setIsPrintReportModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-purple-500" />
            Laporan Konsolidasi & Deteksi Stok Multi-Cabang (PDF)
          </span>
        }
        size="xl"
      >
        <div className="space-y-4">
          {/* Top Control Bar in Modal */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Printer className="w-4 h-4 text-purple-600" /> Kontrol & Pratinjau Cetak Laporan (Print Engine A4)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sesuaikan orientasi kertas dan data yang dicetak sebelum menyimpan sebagai dokumen PDF.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/tenant-settings"
                  target="_blank"
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all flex items-center gap-1"
                  title="Ubah Kop Surat resmi, Alamat, dan Otorisasi Tanda Tangan"
                >
                  <Building className="w-3.5 h-3.5 text-purple-500" />
                  Kustomisasi Template Kop Surat
                </Link>

                <Button
                  variant="gradient-tenant"
                  size="sm"
                  leftIcon={<Printer className="w-4 h-4" />}
                  onClick={handleExecutePrintReport}
                >
                  Cetak / Simpan PDF Sekarang
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ExternalLink className="w-4 h-4" />}
                  onClick={handleOpenPrintTab}
                  title="Buka laporan di tab baru untuk tinjauan penuh sebelum cetak"
                >
                  Buka Tab Baru
                </Button>
              </div>
            </div>

            {/* Quick On-The-Fly Toggles */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">
                  Orientasi Kertas:
                </span>
                <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 p-0.5 bg-white dark:bg-slate-950">
                  <button
                    type="button"
                    onClick={() => setPrintOrientation('landscape')}
                    className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                      printOrientation === 'landscape'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Landscape (A4) - Disarankan
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintOrientation('portrait')}
                    className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                      printOrientation === 'portrait'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Portrait (A4)
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={printShowValuation}
                    onChange={(e) => setPrintShowValuation(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-purple-600 border-slate-300"
                  />
                  <span>Tampilkan Nilai Rupiah (HPP)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={printShowHealthScore}
                    onChange={(e) => setPrintShowHealthScore(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-purple-600 border-slate-300"
                  />
                  <span>Tampilkan Skor Kesehatan Stok</span>
                </label>
              </div>
            </div>
          </div>

          {/* Printable Document Paper */}
          <div
            id="print-consolidation-report"
            className="p-6 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-6 text-slate-900 dark:text-slate-100"
          >
            {/* Kop Surat Dokumen (Dinamis dari Tenant Settings) */}
            <div className="border-b-2 border-slate-900 dark:border-white pb-4 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-black text-sm">
                    {(tenantReportSettings?.companyHeaderName || user?.tenantName || 'DS').substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white uppercase">
                      {tenantReportSettings?.companyHeaderName || user?.tenantName || 'DIGITASUITE • ENTERPRISE WMS'}
                    </h1>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">
                      {tenantReportSettings?.tagline || 'Multi-Branch Inventory & Warehouse Management System'}
                    </p>
                  </div>
                </div>

                {tenantReportSettings?.companyAddress && (
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 max-w-md">
                    📍 {tenantReportSettings.companyAddress}
                  </p>
                )}
                {tenantReportSettings?.companyContact && (
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                    📞 {tenantReportSettings.companyContact}
                  </p>
                )}

                <h2 className="text-sm font-black text-purple-700 dark:text-purple-400 mt-3 uppercase">
                  {tenantReportSettings?.documentTitle || 'LAPORAN KONSOLIDASI & DETEKSI STOK MULTI-CABANG'}
                </h2>
              </div>

              <div className="text-right text-[10px] space-y-0.5 text-slate-600 dark:text-slate-400 font-mono">
                <p><strong>Tanggal Cetak:</strong> {new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}</p>
                <p><strong>Waktu:</strong> {new Date().toLocaleTimeString('id-ID')} WIB</p>
                <p><strong>Dicetak Oleh:</strong> {user?.name} ({user?.role})</p>
                <p><strong>Format Kertas:</strong> {printOrientation.toUpperCase()} A4</p>
              </div>
            </div>

            {/* Ringkasan Eksekutif */}
            <div className="grid grid-cols-4 gap-3 text-center print-avoid-break">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Total Cabang</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {consolidationData?.overallStats.totalBranches || outlets.length}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Total SKU Aktif</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {consolidationData?.overallStats.totalSkus || stockItems.length}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Total Fisik Unit</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {(consolidationData?.overallStats.totalUnits || 0).toLocaleString('id-ID')}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <p className="text-[10px] text-slate-500 uppercase font-mono font-bold">Total Valuasi Aset</p>
                {printShowValuation ? (
                  <p className="text-base font-black text-[#0093E5]">
                    {formatRupiah(consolidationData?.overallStats.totalAssetValuation || 0)}
                  </p>
                ) : (
                  <p className="text-xs font-bold text-slate-400 italic mt-1">
                    [Dirahasiakan]
                  </p>
                )}
              </div>
            </div>

            {/* Tabel 1: Rekapitulasi per Cabang */}
            <div className="space-y-2 print-avoid-break">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                I. Rekapitulasi Persediaan per Cabang Toko
              </h3>
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-mono text-[10px] uppercase">
                    <tr>
                      <th className="px-3 py-2">Nama Cabang</th>
                      <th className="px-2 py-2">Kode</th>
                      <th className="px-2 py-2 text-right">Total Fisik</th>
                      {printShowValuation && <th className="px-3 py-2 text-right">Nilai Valuasi (HPP)</th>}
                      <th className="px-2 py-2 text-center">Aman</th>
                      <th className="px-2 py-2 text-center">Menipis</th>
                      <th className="px-2 py-2 text-center">Habis</th>
                      {printShowHealthScore && <th className="px-2 py-2 text-right">Kesehatan</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(consolidationData?.branchSummaries || []).map((bs) => (
                      <tr key={bs.outletId}>
                        <td className="px-3 py-1.5 font-bold">{bs.outletName}</td>
                        <td className="px-2 py-1.5 font-mono text-[10px] text-slate-500">{bs.outletCode}</td>
                        <td className="px-2 py-1.5 text-right font-mono font-bold">{bs.totalStock.toLocaleString('id-ID')} unit</td>
                        {printShowValuation && (
                          <td className="px-3 py-1.5 text-right font-mono font-bold text-[#0093E5]">
                            {formatRupiah(bs.totalAssetValue)}
                          </td>
                        )}
                        <td className="px-2 py-1.5 text-center text-emerald-600 font-bold">{bs.safeCount}</td>
                        <td className="px-2 py-1.5 text-center text-amber-600 font-bold">{bs.lowStockCount}</td>
                        <td className="px-2 py-1.5 text-center text-rose-600 font-bold">{bs.outOfStockCount}</td>
                        {printShowHealthScore && <td className="px-2 py-1.5 text-right font-bold">{bs.healthScore}%</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tabel 2: Rincian Matriks Distribusi Stok Lintas Cabang */}
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                II. Matriks Distribusi Stok Produk Lintas Cabang
              </h3>
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-mono text-[10px] uppercase">
                    <tr>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Nama Produk</th>
                      <th className="px-2 py-2">Kategori</th>
                      {(consolidationData?.outlets || []).map((o) => (
                        <th key={o.id} className="px-2 py-2 text-center">{o.name}</th>
                      ))}
                      <th className="px-2 py-2 text-right">Total</th>
                      <th className="px-2 py-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(consolidationData?.matrix || []).map((item) => (
                      <tr key={item.productId} className={item.hasDisparity ? 'bg-amber-500/5' : ''}>
                        <td className="px-3 py-1.5 font-mono text-[10px] text-slate-500">{item.sku}</td>
                        <td className="px-3 py-1.5 font-medium">{item.name}</td>
                        <td className="px-2 py-1.5 text-[10px] text-slate-400">{item.category}</td>
                        {(consolidationData?.outlets || []).map((o) => {
                          const val = item.branchStocks[o.id]?.stock ?? 0;
                          return (
                            <td key={o.id} className="px-2 py-1.5 text-center font-mono font-bold">
                              <span className={val <= 0 ? 'text-rose-500' : 'text-slate-800 dark:text-slate-200'}>
                                {val}
                              </span>
                            </td>
                          );
                        })}
                        <td className="px-2 py-1.5 text-right font-mono font-black">{item.totalConsolidatedStock} {item.unit}</td>
                        <td className="px-2 py-1.5 text-center text-[10px]">
                          {item.hasDisparity ? (
                            <span className="text-amber-600 font-bold">⚠️ Ketimpangan</span>
                          ) : item.totalConsolidatedStock <= 0 ? (
                            <span className="text-rose-600 font-bold">Habis</span>
                          ) : (
                            <span className="text-emerald-600 font-bold">Aman</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Kolom Tanda Tangan & Pengesahan (Dinamis dari Tenant Settings) */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <p className="text-slate-500">Dibuat & Diverifikasi oleh:</p>
                <div>
                  <p className="font-bold underline text-slate-900 dark:text-white">
                    {tenantReportSettings?.preparedByName || 'Staff Pelapor Gudang'}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {tenantReportSettings?.preparedByTitle || 'Kepala Gudang / Logistik'}
                  </p>
                </div>
              </div>
              <div className="space-y-12">
                <p className="text-slate-500">Disetujui oleh Penanggung Jawab:</p>
                <div>
                  <p className="font-bold underline text-slate-900 dark:text-white">
                    {tenantReportSettings?.approvedByName || user?.name || 'Owner'}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {tenantReportSettings?.approvedByTitle || `${user?.role} / Pemilik Usaha`}
                  </p>
                </div>
              </div>
            </div>

            {/* Catatan Kaki Dokumen */}
            {tenantReportSettings?.footerNotes && (
              <p className="text-[9px] text-slate-400 italic text-center pt-2 border-t border-slate-100 dark:border-slate-800 print-avoid-break">
                {tenantReportSettings.footerNotes}
              </p>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
