'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { usePosStore, SelectedModifier, HeldCart } from '@/store/pos-store';
import {
  digiPosApi,
  PosProductItem,
  PosCategoryItem,
  PosCustomerItem,
  PosPromoItem,
  PosTableItem,
  PosModifierOptionItem,
  PosModifierGroupItem,
  PosConsolidatedOverview,
} from '@/services/api/digipos-api';
import { PosConsolidatedView } from '@/components/digipos/pos-consolidated-view';
import { profileApi } from '@/services/api/profile-api';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/form-controls';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState } from '@/components/ui/empty-state';
import { PosThermalReceipt } from '@/components/digipos/pos-thermal-receipt';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  QrCode,
  DollarSign,
  FileText,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  Package,
  ArrowLeft,
  Ticket,
  Tag,
  Gift,
  X,
  User,
  Search,
  ChevronDown,
  UserPlus,
  UtensilsCrossed,
  SlidersHorizontal,
  Sparkles,
  PauseCircle,
  PlayCircle,
  Layers,
  Barcode,
  Keyboard,
  Receipt,
  Building,
  Store,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react';

export default function PosTerminalPage() {
  const { user } = useAuthStore();
  const { activeOutlet, outlets, setActiveOutlet } = useOutletStore();
  const isConsolidated = !activeOutlet || activeOutlet.id === 'ALL';
  const [consolidatedData, setConsolidatedData] = useState<PosConsolidatedOverview | null>(null);
  const [isLoadingConsolidated, setIsLoadingConsolidated] = useState(false);

  const fetchConsolidatedData = () => {
    setIsLoadingConsolidated(true);
    digiPosApi
      .getConsolidatedOverview()
      .then((data) => setConsolidatedData(data))
      .catch((err) => console.error('Gagal mengambil data konsolidasi POS:', err))
      .finally(() => setIsLoadingConsolidated(false));
  };

  useEffect(() => {
    if (isConsolidated) {
      fetchConsolidatedData();
    }
  }, [isConsolidated]);
  const {
    cart,
    heldCarts,
    selectedCategory,
    searchQuery,
    selectedCustomer,
    discountAmount,
    activeShift,
    paymentMethod,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateNotes,
    clearCart,
    holdCurrentCart,
    recallHeldCart,
    deleteHeldCart,
    setSelectedCategory,
    setSearchQuery,
    setSelectedCustomer,
    setDiscountAmount,
    setActiveShift,
    setPaymentMethod,
  } = usePosStore();

  const [categories, setCategories] = useState<PosCategoryItem[]>([]);
  const [products, setProducts] = useState<PosProductItem[]>([]);
  const [customers, setCustomers] = useState<PosCustomerItem[]>([]);
  const [promos, setPromos] = useState<PosPromoItem[]>([]);
  const [tables, setTables] = useState<PosTableItem[]>([]);
  const [tenantProfile, setTenantProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Product Customization Modal State (Variants & Modifiers)
  const [customizingProduct, setCustomizingProduct] = useState<PosProductItem | null>(null);
  const [selectedOptionMap, setSelectedOptionMap] = useState<Record<string, PosModifierOptionItem[]>>({});
  const [customQuantity, setCustomQuantity] = useState<number>(1);
  const [customNotes, setCustomNotes] = useState<string>('');

  // F&B Order Type & Table Selection State
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'>('DINE_IN');
  const [selectedTable, setSelectedTable] = useState<PosTableItem | null>(null);

  // Mobile Cart Bottom Sheet State
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  // Dynamic Tenant Tax & Service Charge Settings State
  const [tenantTaxSettings, setTenantTaxSettings] = useState<{
    enableTax: boolean;
    taxPercentage: number;
    enableServiceCharge: boolean;
    serviceChargePercentage: number;
    taxInclusive: boolean;
  }>({
    enableTax: true,
    taxPercentage: 11,
    enableServiceCharge: false,
    serviceChargePercentage: 0,
    taxInclusive: false,
  });

  // Customer Searchable Combobox Dropdown State
  const [isCustDropdownOpen, setIsCustDropdownOpen] = useState(false);
  const [custSearchQuery, setCustSearchQuery] = useState('');
  const custDropdownRef = useRef<HTMLDivElement>(null);

  // Coupon Code & Auto-Applied Promo State
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [autoAppliedPromo, setAutoAppliedPromo] = useState<PosPromoItem | null>(null);
  const [couponError, setCouponError] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  // Manual Discount Modal State
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [manualDiscountType, setManualDiscountType] = useState<'FIXED' | 'PERCENTAGE'>('FIXED');
  const [manualDiscountInput, setManualDiscountInput] = useState<number | ''>('');

  // Pay Modal & Shift Enforcement State
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [isShiftRequiredModalOpen, setIsShiftRequiredModalOpen] = useState(false);
  const [cashAmountInput, setCashAmountInput] = useState<number | ''>('');
  const [dueDateInput, setDueDateInput] = useState<string>(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [dpAmountInput, setDpAmountInput] = useState<number | ''>('');
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<any>(null);
  const [payModalError, setPayModalError] = useState('');

  // Phase 1: Split Payment State
  const [paymentMode, setPaymentMode] = useState<'SINGLE' | 'SPLIT'>('SINGLE');
  const [splitPayments, setSplitPayments] = useState<Array<{ method: string; amount: number; referenceNumber?: string }>>([
    { method: 'CASH', amount: 0 },
    { method: 'QRIS', amount: 0 },
  ]);

  // Phase 1: Hold Cart Modal & State
  const [isHeldCartsModalOpen, setIsHeldCartsModalOpen] = useState(false);
  const [isHoldConfirmModalOpen, setIsHoldConfirmModalOpen] = useState(false);
  const [holdReferenceInput, setHoldReferenceInput] = useState('');

  // Phase 1: Shortcuts Guide Modal
  const [isShortcutsHelpOpen, setIsShortcutsHelpOpen] = useState(false);

  // Search input element ref for keyboard shortcuts
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Add Customer Modal
  const [isAddCustModalOpen, setIsAddCustModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  // Out-of-Stock Alert Modal State
  const [stockAlertModal, setStockAlertModal] = useState<{
    isOpen: boolean;
    productName: string;
    availableStock: number;
    requestedQty?: number;
  }>({
    isOpen: false,
    productName: '',
    availableStock: 0,
    requestedQty: 1,
  });

  const [customizationError, setCustomizationError] = useState('');

  // Tenant Category & F&B Feature Guard
  const [tenantCategory, setTenantCategory] = useState<string>('');

  const catLower = (tenantCategory || '').toLowerCase();
  const isExplicitRetail = ['retail', 'perdagangan', 'toko', 'atk', 'fashion', 'minimarket', 'sembako', 'elektronik'].some((r) => catLower.includes(r));
  const isFnB = Boolean(
    !isExplicitRetail &&
      catLower &&
      (catLower.includes('f&b') ||
        catLower.includes('fnb') ||
        catLower.includes('makanan') ||
        catLower.includes('minuman') ||
        catLower.includes('restoran') ||
        catLower.includes('resto') ||
        catLower.includes('kafe') ||
        catLower.includes('cafe') ||
        catLower.includes('kuliner') ||
        catLower.includes('warung') ||
        catLower.includes('kopi'))
  );

  const [enableDebtPayment, setEnableDebtPayment] = useState<boolean>(true);

  // Audio beep feedback synthesizer for barcode scanner
  const playBeepSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 pitch
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {
      // Audio autoplay policy fallback
    }
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const targetOutletId = (!activeOutlet || activeOutlet.id === 'ALL') ? undefined : activeOutlet.id;
      const [catsData, prodsData, custsData, promosData, tablesData, profile] = await Promise.all([
        digiPosApi.getCategories().catch(() => []),
        digiPosApi.getProducts(targetOutletId).catch(() => []),
        digiPosApi.getCustomers().catch(() => []),
        digiPosApi.getPromos().catch(() => []),
        digiPosApi.getTables(targetOutletId).catch(() => []),
        profileApi.getTenantProfile().catch(() => null),
      ]);

      setCategories(catsData);
      setProducts(prodsData);
      setCustomers(custsData);
      setPromos(promosData);
      setTables(tablesData);

      if (profile) {
        setTenantProfile(profile);
        setTenantCategory(profile.businessCategory || '');
        setEnableDebtPayment(profile.enableDebtPayment ?? true);
        setTenantTaxSettings({
          enableTax: profile.enableTax ?? true,
          taxPercentage: Number(profile.taxPercentage) || 11,
          enableServiceCharge: profile.enableServiceCharge ?? false,
          serviceChargePercentage: Number(profile.serviceChargePercentage) || 0,
          taxInclusive: profile.taxInclusive ?? false,
        });

        const pCat = (profile.businessCategory || '').toLowerCase();
        const pIsRetail = ['retail', 'perdagangan', 'toko', 'atk', 'fashion', 'minimarket', 'sembako', 'elektronik'].some((r) => pCat.includes(r));
        const pIsFnB = !pIsRetail && (
          pCat.includes('f&b') ||
          pCat.includes('fnb') ||
          pCat.includes('makanan') ||
          pCat.includes('minuman') ||
          pCat.includes('restoran') ||
          pCat.includes('resto') ||
          pCat.includes('kafe') ||
          pCat.includes('cafe') ||
          pCat.includes('kuliner') ||
          pCat.includes('warung') ||
          pCat.includes('kopi')
        );
        if (!pIsFnB) {
          setOrderType('TAKEAWAY');
          setSelectedTable(null);
        }
      }

      if (activeOutlet?.id && activeOutlet.id !== 'ALL') {
        try {
          const shift = await digiPosApi.getActiveShift(activeOutlet.id);
          setActiveShift(shift);
        } catch {
          setActiveShift(null);
        }
      } else {
        setActiveShift(null);
      }
    } catch (err) {
      console.error('Failed to load POS terminal data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeOutlet]);

  // Global Hardware Barcode Scanner & Keyboard Shortcuts Listener
  useEffect(() => {
    let barcodeBuffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Functional Shortcuts
      if (e.key === 'F1') {
        e.preventDefault();
        setIsShortcutsHelpOpen((prev) => !prev);
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        const searchEl = document.getElementById('pos-search-input') as HTMLInputElement;
        if (searchEl) {
          searchEl.focus();
          searchEl.select();
        }
        return;
      }
      if (e.key === 'F4') {
        e.preventDefault();
        setIsCustDropdownOpen((prev) => !prev);
        return;
      }
      if (e.key === 'F7') {
        e.preventDefault();
        if (cart.length > 0) {
          setIsHoldConfirmModalOpen(true);
        } else {
          setIsHeldCartsModalOpen(true);
        }
        return;
      }
      if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0 && !isPayModalOpen) {
          handleCheckoutClick();
        }
        return;
      }
      if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) {
          clearCart();
        }
        return;
      }
      if (e.key === 'Escape') {
        setIsPayModalOpen(false);
        setIsDiscountModalOpen(false);
        setIsAddCustModalOpen(false);
        setIsCustDropdownOpen(false);
        setCustomizingProduct(null);
        setIsHeldCartsModalOpen(false);
        setIsHoldConfirmModalOpen(false);
        setIsShortcutsHelpOpen(false);
        return;
      }

      // 2. Hardware Barcode Scanner Keystroke Buffer Interception
      const now = Date.now();
      const timeDiff = now - lastKeyTime;
      lastKeyTime = now;

      // Scanner outputs characters rapidly (< 50ms interval)
      if (timeDiff > 65) {
        barcodeBuffer = '';
      }

      if (e.key === 'Enter') {
        if (barcodeBuffer.length >= 3) {
          const scannedCode = barcodeBuffer.trim().toLowerCase();
          const matchedProd = products.find(
            (p) =>
              (p.sku && p.sku.toLowerCase() === scannedCode) ||
              p.name.toLowerCase() === scannedCode
          );

          if (matchedProd) {
            e.preventDefault();
            playBeepSound();
            if (matchedProd.modifierGroups && matchedProd.modifierGroups.length > 0) {
              handleProductCardClick(matchedProd);
            } else {
              addToCart(matchedProd);
            }
            barcodeBuffer = '';
            return;
          }
        }
        barcodeBuffer = '';
      } else if (e.key.length === 1) {
        barcodeBuffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [products, cart, isPayModalOpen]);

  // Click Outside to Close Customer Combobox Dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (custDropdownRef.current && !custDropdownRef.current.contains(event.target as Node)) {
        setIsCustDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter Products based on Category & Search
  const filteredProducts = products.filter((prod) => {
    const matchCat = selectedCategory ? prod.categoryId === selectedCategory : true;
    const matchSearch =
      searchQuery === '' ||
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (prod.sku && prod.sku.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCat && matchSearch && prod.isActive;
  });

  // Calculate Subtotal with custom modifier prices
  const subtotal = cart.reduce((sum, item) => {
    const effectivePrice = item.unitPrice || item.product.price;
    return sum + Number(effectivePrice) * item.quantity;
  }, 0);

  // Total Quantity of items in Cart
  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Auto-Apply Best Promotion when Cart / Subtotal Changes
  useEffect(() => {
    if (appliedCoupon || cart.length === 0) {
      if (!appliedCoupon) setDiscountAmount(0);
      setAutoAppliedPromo(null);
      return;
    }

    const autoPromos = promos.filter((p) => p.isActive && p.promoType === 'AUTOMATIC');
    let bestDiscount = 0;
    let selectedPromo: PosPromoItem | null = null;

    for (const promo of autoPromos) {
      if (subtotal >= Number(promo.minSubtotal || 0)) {
        let disc = 0;
        if (promo.discountType === 'PERCENTAGE') {
          disc = (subtotal * Number(promo.discountValue)) / 100;
        } else if (promo.discountType === 'FIXED') {
          disc = Number(promo.discountValue);
        } else if (promo.discountType === 'BOGO' && promo.buyProductId && promo.getProductId) {
          const buyItem = cart.find((i) => i.product.id === promo.buyProductId);
          const getItem = cart.find((i) => i.product.id === promo.getProductId);
          if (buyItem && getItem && buyItem.quantity >= (promo.buyQuantity || 1)) {
            const freeQty = Math.min(
              getItem.quantity,
              Math.floor(buyItem.quantity / (promo.buyQuantity || 1)) * (promo.getQuantity || 1)
            );
            disc = freeQty * Number(getItem.product.price);
          }
        }
        if (disc > bestDiscount) {
          bestDiscount = disc;
          selectedPromo = promo;
        }
      }
    }

    if (bestDiscount > 0) {
      setDiscountAmount(bestDiscount);
      setAutoAppliedPromo(selectedPromo);
    } else {
      setDiscountAmount(0);
      setAutoAppliedPromo(null);
    }
  }, [cart, subtotal, promos, appliedCoupon]);

  // Financial Calculations
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const serviceChargeAmount = tenantTaxSettings.enableServiceCharge
    ? Math.round((afterDiscount * tenantTaxSettings.serviceChargePercentage) / 100)
    : 0;

  const baseForTax = afterDiscount + serviceChargeAmount;
  let taxAmount = 0;
  let totalAmount = 0;

  if (tenantTaxSettings.enableTax) {
    if (tenantTaxSettings.taxInclusive) {
      taxAmount = Math.round(baseForTax - baseForTax / (1 + tenantTaxSettings.taxPercentage / 100));
      totalAmount = baseForTax;
    } else {
      taxAmount = Math.round((baseForTax * tenantTaxSettings.taxPercentage) / 100);
      totalAmount = baseForTax + taxAmount;
    }
  } else {
    totalAmount = baseForTax;
  }

  // Handle Product Click
  const handleProductCardClick = (prod: PosProductItem) => {
    const availableStock = Number(prod.stock || 0);
    if (availableStock <= 0) {
      setStockAlertModal({
        isOpen: true,
        productName: prod.name,
        availableStock: 0,
        requestedQty: 1,
      });
      return;
    }

    // Check existing cart quantity for this product
    const currentInCart = cart
      .filter((i) => i.product.id === prod.id)
      .reduce((sum, i) => sum + i.quantity, 0);

    if (currentInCart >= availableStock) {
      setStockAlertModal({
        isOpen: true,
        productName: prod.name,
        availableStock,
        requestedQty: currentInCart + 1,
      });
      return;
    }

    if (prod.modifierGroups && prod.modifierGroups.length > 0) {
      setCustomizingProduct(prod);
      setCustomQuantity(1);
      setCustomNotes('');
      setCustomizationError('');

      const initialMap: Record<string, PosModifierOptionItem[]> = {};
      prod.modifierGroups.forEach((grp) => {
        if (grp.selectionType === 'SINGLE') {
          const defaultOpt = grp.options?.find((o) => o.isDefault) || (grp.isRequired && grp.options ? grp.options[0] : null);
          if (defaultOpt) {
            initialMap[grp.id] = [defaultOpt];
          }
        } else {
          initialMap[grp.id] = grp.options?.filter((o) => o.isDefault) || [];
        }
      });
      setSelectedOptionMap(initialMap);
    } else {
      addToCart(prod);
      playBeepSound();
    }
  };

  const handleOptionToggle = (group: PosModifierGroupItem, option: PosModifierOptionItem) => {
    setCustomizationError('');
    setSelectedOptionMap((prev) => {
      const currentSelected = prev[group.id] || [];
      if (group.selectionType === 'SINGLE') {
        return { ...prev, [group.id]: [option] };
      } else {
        const isAlreadySelected = currentSelected.some((o) => o.id === option.id);
        if (isAlreadySelected) {
          return { ...prev, [group.id]: currentSelected.filter((o) => o.id !== option.id) };
        } else {
          return { ...prev, [group.id]: [...currentSelected, option] };
        }
      }
    });
  };

  const handleConfirmCustomization = () => {
    if (!customizingProduct) return;
    setCustomizationError('');

    const availableStock = Number(customizingProduct.stock || 0);
    const currentInCart = cart
      .filter((i) => i.product.id === customizingProduct.id)
      .reduce((sum, i) => sum + i.quantity, 0);

    if (currentInCart + customQuantity > availableStock) {
      setStockAlertModal({
        isOpen: true,
        productName: customizingProduct.name,
        availableStock,
        requestedQty: currentInCart + customQuantity,
      });
      return;
    }

    for (const grp of customizingProduct.modifierGroups || []) {
      if (grp.isRequired) {
        const selected = selectedOptionMap[grp.id] || [];
        if (selected.length === 0) {
          setCustomizationError(`Pilihan varian '${grp.name}' wajib dipilih.`);
          return;
        }
      }
    }

    const flatModifiers: SelectedModifier[] = [];
    Object.entries(selectedOptionMap).forEach(([groupId, options]) => {
      const grp = customizingProduct.modifierGroups?.find((g) => g.id === groupId);
      options.forEach((opt) => {
        flatModifiers.push({
          groupId,
          groupName: grp?.name || 'Varian',
          optionId: opt.id,
          name: opt.name,
          priceDelta: Number(opt.priceDelta || 0),
        });
      });
    });

    addToCart(customizingProduct, flatModifiers, customQuantity, customNotes);
    playBeepSound();
    setCustomizingProduct(null);
  };

  const calculateCustomUnitPrice = () => {
    if (!customizingProduct) return 0;
    let base = Number(customizingProduct.price || 0);
    Object.values(selectedOptionMap).forEach((options) => {
      options.forEach((opt) => {
        base += Number(opt.priceDelta || 0);
      });
    });
    return base;
  };

  // Coupon Handlers
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponError('');
    setIsValidatingCoupon(true);

    try {
      const promo = await digiPosApi.validateCoupon(couponInput.trim(), subtotal);
      setAppliedCoupon(promo);
      let disc = 0;
      if (promo.discountType === 'PERCENTAGE') {
        disc = (subtotal * Number(promo.discountValue)) / 100;
      } else if (promo.discountType === 'FIXED') {
        disc = Number(promo.discountValue);
      }
      setDiscountAmount(disc);
      setCouponInput('');
    } catch (err: any) {
      setCouponError(err.message || 'Kupon tidak valid atau syarat belanja belum terpenuhi.');
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponError('');
  };

  const handleApplyManualDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(manualDiscountInput);
    if (isNaN(val) || val <= 0) {
      setDiscountAmount(0);
      setIsDiscountModalOpen(false);
      return;
    }

    let disc = 0;
    if (manualDiscountType === 'FIXED') {
      disc = Math.min(subtotal, val);
    } else {
      disc = Math.min(subtotal, (subtotal * Math.min(100, val)) / 100);
    }
    setDiscountAmount(disc);
    setAppliedCoupon(null);
    setAutoAppliedPromo(null);
    setIsDiscountModalOpen(false);
  };

  // Hold Cart Actions
  const handleHoldCartClick = () => {
    if (cart.length === 0) return;
    setHoldReferenceInput(selectedCustomer?.name || selectedTable?.tableNumber || `Antrean #${heldCarts.length + 1}`);
    setIsHoldConfirmModalOpen(true);
  };

  const handleConfirmHoldCart = (e: React.FormEvent) => {
    e.preventDefault();
    holdCurrentCart(holdReferenceInput, orderType, selectedTable?.id, selectedTable?.tableNumber);
    setIsHoldConfirmModalOpen(false);
    setHoldReferenceInput('');
  };

  const handleRecallCart = (heldId: string) => {
    const recalled = recallHeldCart(heldId);
    if (recalled) {
      if (recalled.orderType) setOrderType(recalled.orderType as any);
      if (recalled.tableId) {
        const tbl = tables.find((t) => t.id === recalled.tableId);
        if (tbl) setSelectedTable(tbl);
      }
      setIsHeldCartsModalOpen(false);
    }
  };

  // Split Payment Calculations & Handlers
  const totalSplitPaid = splitPayments.reduce((acc, sp) => acc + Number(sp.amount || 0), 0);
  const remainingSplitAmount = Math.max(0, totalAmount - totalSplitPaid);

  const handleAddSplitRow = () => {
    setSplitPayments([...splitPayments, { method: 'CASH', amount: 0 }]);
  };

  const handleRemoveSplitRow = (idx: number) => {
    if (splitPayments.length <= 1) return;
    setSplitPayments(splitPayments.filter((_, i) => i !== idx));
  };

  const handleUpdateSplitRow = (idx: number, field: 'method' | 'amount', val: any) => {
    const updated = [...splitPayments];
    updated[idx] = { ...updated[idx], [field]: val };
    setSplitPayments(updated);
  };

  const handleFillRemainingSplit = (idx: number) => {
    const currentOthers = splitPayments.filter((_, i) => i !== idx).reduce((sum, sp) => sum + Number(sp.amount || 0), 0);
    const need = Math.max(0, totalAmount - currentOthers);
    handleUpdateSplitRow(idx, 'amount', need);
  };

  // Pay Modal Handlers
  const handleCheckoutClick = () => {
    if (!activeShift) {
      setIsShiftRequiredModalOpen(true);
      return;
    }
    if (cart.length === 0) return;

    // Validate if any item in cart exceeds available stock in this outlet
    for (const item of cart) {
      const availableStock = Number(item.product.stock || 0);
      const totalForProduct = cart
        .filter((i) => i.product.id === item.product.id)
        .reduce((sum, i) => sum + i.quantity, 0);

      if (availableStock <= 0 || totalForProduct > availableStock) {
        setStockAlertModal({
          isOpen: true,
          productName: item.product.name,
          availableStock,
          requestedQty: totalForProduct,
        });
        return;
      }
    }

    setCashAmountInput(totalAmount);
    setPayModalError('');
    setPaymentMode('SINGLE');
    setSplitPayments([
      { method: 'CASH', amount: Math.round(totalAmount / 2) },
      { method: 'QRIS', amount: totalAmount - Math.round(totalAmount / 2) },
    ]);
    setIsMobileCartOpen(false);
    setIsPayModalOpen(true);
  };

  const cashReceived = Number(cashAmountInput) || 0;
  const changeAmount = Math.max(0, cashReceived - totalAmount);

  const handleProcessPayment = async () => {
    setPayModalError('');

    if (!activeShift) {
      setIsShiftRequiredModalOpen(true);
      return;
    }

    // Validate stock before sending order
    for (const item of cart) {
      const availableStock = Number(item.product.stock || 0);
      const totalForProduct = cart
        .filter((i) => i.product.id === item.product.id)
        .reduce((sum, i) => sum + i.quantity, 0);

      if (availableStock <= 0 || totalForProduct > availableStock) {
        setPayModalError(
          `Stok tidak mencukupi: Produk '${item.product.name}' hanya tersedia ${availableStock} ${item.product.unit || 'Pcs'}, namun dipesan ${totalForProduct}.`
        );
        return;
      }
    }

    if (paymentMode === 'SINGLE') {
      if (paymentMethod === 'CASH' && cashReceived < totalAmount) {
        setPayModalError(`Uang tunai fisik diterima kurang dari total belanja (Rp ${totalAmount.toLocaleString('id-ID')}).`);
        return;
      }
      if (paymentMethod === 'DEBT' && !selectedCustomer) {
        setPayModalError('Metode Kasbon memerlukan Pelanggan Terdaftar.');
        return;
      }
    } else {
      // Split Payment Validation
      const activeSplits = splitPayments
        .map((sp) => ({ ...sp, amount: Number(sp.amount) || 0 }))
        .filter((sp) => sp.amount > 0);
      const activeSplitTotal = activeSplits.reduce((acc, sp) => acc + sp.amount, 0);

      if (activeSplitTotal < totalAmount) {
        setPayModalError(`Total pembayaran multi-bayar (Rp ${activeSplitTotal.toLocaleString('id-ID')}) kurang dari total tagihan (Rp ${totalAmount.toLocaleString('id-ID')}).`);
        return;
      }
    }

    setIsProcessingOrder(true);
    try {
      let finalPaymentMethod = paymentMethod;
      let finalSplitPayments: Array<{ method: string; amount: number; referenceNumber?: string }> | undefined = undefined;
      let finalCashAmount = paymentMethod === 'CASH' ? cashReceived : totalAmount;

      if (paymentMode === 'SPLIT') {
        const activeSplits = splitPayments
          .map((sp) => ({ ...sp, amount: Number(sp.amount) || 0 }))
          .filter((sp) => sp.amount > 0);

        // Smart Single-Method Auto-Fallback: Jika hanya 1 metode yang terisi bernilai > 0
        if (activeSplits.length === 1) {
          finalPaymentMethod = activeSplits[0].method as 'CASH' | 'QRIS' | 'TRANSFER' | 'DEBT';
          finalSplitPayments = undefined;
          finalCashAmount = activeSplits[0].method === 'CASH' ? activeSplits[0].amount : totalAmount;
        } else {
          finalPaymentMethod = 'SPLIT';
          finalSplitPayments = activeSplits;
          const splitCash = activeSplits.find((s) => s.method === 'CASH');
          finalCashAmount = splitCash ? splitCash.amount : 0;
        }
      }

      const effectiveOutletId = (!activeOutlet || activeOutlet.id === 'ALL')
        ? (outlets.find((o) => o.isMain)?.id || outlets[0]?.id || 'otl-01')
        : activeOutlet.id;

      const order = await digiPosApi.createOrder({
        outletId: effectiveOutletId,
        shiftId: activeShift.id,
        customerId: selectedCustomer?.id,
        customerName: selectedCustomer?.name || 'Pelanggan Umum',
        tableId: (isFnB && orderType === 'DINE_IN') ? selectedTable?.id : undefined,
        tableName: (isFnB && orderType === 'DINE_IN') ? selectedTable?.tableNumber : undefined,
        orderType: isFnB ? orderType : 'TAKEAWAY',
        dueDate: finalPaymentMethod === 'DEBT' ? dueDateInput : undefined,
        dpAmount: finalPaymentMethod === 'DEBT' ? (Number(dpAmountInput) || 0) : undefined,
        discountAmount,
        serviceChargeAmount,
        taxAmount,
        cashAmount: finalCashAmount,
        paymentMethod: finalPaymentMethod,
        splitPayments: finalSplitPayments,
        items: cart.map((item) => ({
          productId: item.product.id,
          productName: item.product.name,
          sku: item.product.sku,
          price: item.unitPrice || item.product.price,
          costPrice: item.product.costPrice,
          quantity: item.quantity,
          selectedModifiers: item.selectedModifiers || undefined,
          notes: item.notes || undefined,
        })),
      });

      setCompletedOrder(order);
      clearCart();
      setDiscountAmount(0);
      setAppliedCoupon(null);
      setAutoAppliedPromo(null);
      setSelectedTable(null);
      loadData();
    } catch (err: any) {
      setPayModalError(err.message || 'Gagal memproses transaksi kasir.');
    } finally {
      setIsProcessingOrder(false);
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await digiPosApi.createCustomer({
        name: newCustName,
        phoneNumber: newCustPhone,
      });
      setCustomers([...customers, created]);
      setSelectedCustomer(created);
      setIsAddCustModalOpen(false);
      setNewCustName('');
      setNewCustPhone('');
    } catch (err) {
      console.error('Failed to create customer:', err);
    }
  };

  // Shared Cart Content Renderer for Desktop Side-by-Side and Mobile Slide-Up Drawer
  const renderCartContent = (isMobileDrawer = false) => (
    <div className="space-y-4">
      {/* Customer & Order Type Selector */}
      <div className="space-y-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        {/* Order Type & Table (F&B) */}
        {isFnB && (
          <div className="grid grid-cols-2 gap-2">
            <Select
              label="Tipe Pesanan"
              value={orderType}
              onChange={(e) => setOrderType(e.target.value as any)}
              options={[
                { value: 'DINE_IN', label: 'Dine-In (Makan di Tempat)' },
                { value: 'TAKEAWAY', label: 'Takeaway (Bungkus)' },
                { value: 'DELIVERY', label: 'Delivery' },
              ]}
            />

            {orderType === 'DINE_IN' ? (
              <Select
                label="Pilih Meja"
                value={selectedTable?.id || ''}
                onChange={(e) => {
                  const tbl = tables.find((t) => t.id === e.target.value);
                  setSelectedTable(tbl || null);
                }}
                options={[
                  {
                    value: '',
                    label: tables.length > 0 ? 'Pilih Meja...' : 'Belum ada meja (Atur di Menu Meja)',
                  },
                  ...tables.map((t) => ({
                    value: t.id,
                    label: `${t.tableNumber} (${t.status})`,
                  })),
                ]}
              />
            ) : (
              <div className="space-y-1 w-full">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Status Meja</label>
                <div className="w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 text-center">
                  Tanpa Meja (Bungkus/Delivery)
                </div>
              </div>
            )}
          </div>
        )}

        {/* Customer Selector Combobox Dropdown */}
        <div className="relative" ref={custDropdownRef}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Pelanggan (F4):</span>
            {selectedCustomer && (
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-[10px] text-rose-500 hover:underline font-bold"
              >
                Batal Pilih
              </button>
            )}
          </div>

          <div
            onClick={() => setIsCustDropdownOpen(!isCustDropdownOpen)}
            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-[#0093E5] flex items-center justify-between text-xs cursor-pointer"
          >
            <div className="flex items-center gap-2 truncate">
              <User className="w-3.5 h-3.5 text-[#0093E5] shrink-0" />
              <span className="font-bold text-slate-900 dark:text-white truncate">
                {selectedCustomer ? selectedCustomer.name : 'Pelanggan Umum (Tanpa Nama)'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>

          {isCustDropdownOpen && (
            <div className="absolute top-full left-0 right-0 mt-1.5 p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl z-50 space-y-2">
              <Input
                placeholder="Cari nama / nomor WA pelanggan..."
                value={custSearchQuery}
                onChange={(e) => setCustSearchQuery(e.target.value)}
                className="text-xs"
                autoFocus
              />

              <div className="max-h-40 overflow-y-auto space-y-1">
                <div
                  onClick={() => {
                    setSelectedCustomer(null);
                    setIsCustDropdownOpen(false);
                  }}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer text-slate-600"
                >
                  Pelanggan Umum
                </div>

                {customers
                  .filter(
                    (c) =>
                      c.name.toLowerCase().includes(custSearchQuery.toLowerCase()) ||
                      (c.phoneNumber && c.phoneNumber.includes(custSearchQuery))
                  )
                  .map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedCustomer(c);
                        setIsCustDropdownOpen(false);
                      }}
                      className="p-2 rounded-lg hover:bg-[#0093E5]/10 text-xs cursor-pointer flex justify-between items-center"
                    >
                      <span className="font-bold text-slate-900 dark:text-white">{c.name}</span>
                      {c.phoneNumber && <span className="text-[10px] text-slate-400 font-mono">{c.phoneNumber}</span>}
                    </div>
                  ))}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  className="w-full"
                  leftIcon={<UserPlus className="w-3.5 h-3.5 text-[#0093E5]" />}
                  onClick={() => {
                    setIsCustDropdownOpen(false);
                    setIsAddCustModalOpen(true);
                  }}
                >
                  + Tambah Pelanggan Baru
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cart Items List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-[#0093E5]" />
            Item Keranjang ({totalCartItems})
          </span>
          {cart.length > 0 && (
            <button onClick={clearCart} className="text-[11px] text-rose-500 hover:underline">
              Kosongkan
            </button>
          )}
        </div>

        <div className={`${isMobileDrawer ? 'max-h-64' : 'max-h-56'} overflow-y-auto space-y-2 pr-1`}>
          {cart.length > 0 ? (
            cart.map((item) => {
              const itemUnitPrice = item.unitPrice || item.product.price;
              return (
                <div
                  key={item.cartItemId}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1">
                      <h5 className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight">
                        {item.product.name}
                      </h5>
                      <span className="font-mono text-[11px] text-[#0093E5] font-bold">
                        Rp {Number(itemUnitPrice).toLocaleString('id-ID')}
                      </span>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
                      <button
                        onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono font-bold text-xs px-1 min-w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => {
                          const availableStock = Number(item.product.stock || 0);
                          const currentTotalQtyForProduct = cart
                            .filter((i) => i.product.id === item.product.id)
                            .reduce((sum, i) => sum + i.quantity, 0);

                          if (currentTotalQtyForProduct + 1 > availableStock) {
                            setStockAlertModal({
                              isOpen: true,
                              productName: item.product.name,
                              availableStock,
                              requestedQty: currentTotalQtyForProduct + 1,
                            });
                            return;
                          }
                          updateQuantity(item.cartItemId, item.quantity + 1);
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Selected Modifiers Pills */}
                  {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {item.selectedModifiers.map((mod, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                        >
                          <span>{mod.name}</span>
                          {Number(mod.priceDelta) > 0 && (
                            <span className="font-bold">+Rp {Number(mod.priceDelta).toLocaleString('id-ID')}</span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Order Notes / Special Request */}
                  <div className="pt-1 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Catatan pesanan (opsional)..."
                      value={item.notes || ''}
                      onChange={(e) => updateNotes(item.cartItemId, e.target.value)}
                      className="text-[11px] bg-transparent border-0 border-b border-transparent focus:border-[#0093E5] focus:ring-0 p-0 text-slate-500 dark:text-slate-400 w-full placeholder:text-slate-400 placeholder:italic"
                    />
                    <button
                      onClick={() => removeFromCart(item.cartItemId)}
                      className="text-slate-400 hover:text-rose-500 transition-colors p-0.5 shrink-0"
                      title="Hapus dari keranjang"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <ShoppingBag className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-xs text-slate-400 font-bold">Keranjang masih kosong</p>
              <p className="text-[10px] text-slate-400">Pilih produk di katalog untuk ditambahkan</p>
            </div>
          )}
        </div>
      </div>

      {/* Promos & Discounts */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        {appliedCoupon ? (
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs font-bold text-emerald-600">
            <span className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" /> Kupon: {appliedCoupon.code} (-Rp {discountAmount.toLocaleString('id-ID')})
            </span>
            <button onClick={handleRemoveCoupon} className="p-0.5 rounded hover:bg-emerald-500/20">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : autoAppliedPromo ? (
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs font-bold text-purple-600">
            <span className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" /> Promo Otomatis: {autoAppliedPromo.name} (-Rp {discountAmount.toLocaleString('id-ID')})
            </span>
            <button onClick={handleRemoveCoupon} className="p-0.5 rounded hover:bg-purple-500/20">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <Input
              placeholder="Input Kode Kupon / Voucher..."
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              className="text-xs"
            />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              isLoading={isValidatingCoupon}
              disabled={!couponInput.trim() || cart.length === 0}
            >
              Terapkan
            </Button>
          </form>
        )}

        <div className="flex justify-between items-center pt-1">
          <span className="text-[11px] text-slate-400">Atau diskon toko:</span>
          <Button
            variant="outline"
            size="xs"
            leftIcon={<Tag className="w-3 h-3 text-amber-500" />}
            onClick={() => setIsDiscountModalOpen(true)}
          >
            Diskon Manual
          </Button>
        </div>
      </div>

      {/* Subtotal Calculation Box */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
        <div className="flex items-center justify-between text-slate-500">
          <span>Subtotal Produk</span>
          <span className="font-mono font-bold text-slate-900 dark:text-white">
            Rp {subtotal.toLocaleString('id-ID')}
          </span>
        </div>

        {discountAmount > 0 && (
          <div className="flex items-center justify-between text-slate-500">
            <span>Diskon Toko / Promo</span>
            <span className="font-mono font-bold text-amber-500">
              - Rp {discountAmount.toLocaleString('id-ID')}
            </span>
          </div>
        )}

        {tenantTaxSettings.enableServiceCharge && serviceChargeAmount > 0 && (
          <div className="flex items-center justify-between text-slate-500">
            <span>Biaya Layanan ({tenantTaxSettings.serviceChargePercentage}%)</span>
            <span className="font-mono font-bold text-amber-500">
              + Rp {serviceChargeAmount.toLocaleString('id-ID')}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-slate-500">
          <span>
            Pajak ({tenantTaxSettings.enableTax ? `${tenantTaxSettings.taxPercentage}%` : '0%'})
            {tenantTaxSettings.taxInclusive ? ' (Inc)' : ''}
          </span>
          <span className="font-mono font-bold text-slate-900 dark:text-white">
            {tenantTaxSettings.taxInclusive
              ? `(Inc. Rp ${taxAmount.toLocaleString('id-ID')})`
              : `+ Rp ${taxAmount.toLocaleString('id-ID')}`}
          </span>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="font-extrabold text-slate-900 dark:text-white text-sm">TOTAL BAYAR</span>
          <span className="font-mono font-black text-lg text-[#0093E5]">
            Rp {totalAmount.toLocaleString('id-ID')}
          </span>
        </div>

        {/* Main Pay Button */}
        <Button
          variant={!activeShift ? 'warning' : 'gradient-tenant'}
          size="lg"
          className="w-full mt-2 font-bold py-3 text-sm shadow-md"
          disabled={cart.length === 0}
          onClick={handleCheckoutClick}
        >
          {!activeShift ? 'BUKA SHIFT DAHULU' : 'PROSES BAYAR (F8)'}
        </Button>

        {/* Phase 1: Fast Hold Cart & Reset Cart Row */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            disabled={cart.length === 0}
            onClick={handleHoldCartClick}
            leftIcon={<PauseCircle className="w-3.5 h-3.5 text-amber-500" />}
            className="text-xs font-semibold"
          >
            Gantung (F7)
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={cart.length === 0}
            onClick={clearCart}
            leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
            className="text-xs font-semibold text-rose-500 hover:text-rose-600"
          >
            Reset (F9)
          </Button>
        </div>
      </div>
    </div>
  );

  if (!user) return null;

  return (
    <div className="space-y-3 sm:space-y-4 max-w-7xl mx-auto pb-20 lg:pb-12">
      {/* Top Navigation & Fast Actions Banner */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <Link href="/digipos">
            <Button variant="outline" size="xs" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Dashboard
            </Button>
          </Link>

          {isFnB && (
            <Link href="/digipos/tables">
              <Button variant="outline" size="xs" leftIcon={<UtensilsCrossed className="w-3.5 h-3.5 text-[#0093E5]" />}>
                Meja
              </Button>
            </Link>
          )}

          <Link href="/digipos/promos" className="hidden sm:inline-block">
            <Button variant="outline" size="xs" leftIcon={<Ticket className="w-3.5 h-3.5 text-amber-500" />}>
              Promo
            </Button>
          </Link>

          {/* Phase 1: Held Carts Header Badge */}
          <Button
            variant="outline"
            size="xs"
            leftIcon={<PauseCircle className="w-3.5 h-3.5 text-amber-500" />}
            onClick={() => setIsHeldCartsModalOpen(true)}
            className="relative"
          >
            <span>Antrean</span>
            {heldCarts.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 text-[9px] font-mono font-bold bg-amber-500 text-white rounded-full">
                {heldCarts.length}
              </span>
            )}
          </Button>

          {/* Desktop Only: Keyboard Shortcuts Guide Button */}
          <Button
            variant="ghost"
            size="xs"
            leftIcon={<Keyboard className="w-3.5 h-3.5 text-slate-500" />}
            onClick={() => setIsShortcutsHelpOpen(true)}
            className="hidden sm:inline-flex"
          >
            Shortcuts (F1)
          </Button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isConsolidated ? (
            <Badge variant="info" size="sm" icon={<Building className="w-3.5 h-3.5" />}>
              Semua Cabang
            </Badge>
          ) : activeShift ? (
            <Badge variant="success" size="sm" icon={<Clock className="w-3.5 h-3.5" />}>
              {activeShift.cashierName || 'Kasir'}
            </Badge>
          ) : (
            <div className="flex items-center gap-1.5">
              <Badge variant="danger" size="sm" icon={<AlertCircle className="w-3.5 h-3.5" />}>
                Shift Terkunci
              </Badge>
              <Link href="/digipos/shifts">
                <Button variant="warning" size="xs">
                  Buka Shift
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* If Consolidated Mode ("ALL"), Prompt to Select an Outlet */}
      {isConsolidated ? (
        <div className="max-w-2xl mx-auto py-12 px-6 text-center space-y-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-[#0093E5]/10 border border-[#0093E5]/20 text-[#0093E5] mx-auto flex items-center justify-center">
            <Store className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Pilih Cabang Kasir untuk Memulai Transaksi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-lg mx-auto">
              Anda sedang berada dalam mode <strong>Semua Cabang (Konsolidasi)</strong>. Mesin kasir fisik POS dan pembukaan shift harus diikatkan ke cabang toko tertentu. Silakan pilih cabang kasir di bawah ini untuk memulai transaksi:
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {outlets.map((otl) => (
              <Button
                key={otl.id}
                variant="outline"
                size="sm"
                onClick={() => setActiveOutlet(otl)}
                className="hover:border-[#0093E5] hover:text-[#0093E5] text-xs font-semibold"
                leftIcon={<Store className="w-4 h-4 text-[#0093E5]" />}
                rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
              >
                {otl.name} {otl.isMain ? '(Pusat)' : ''}
              </Button>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <Link href="/digipos">
              <Button variant="ghost" size="sm" className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white">
                ← Kembali ke Dashboard Konsolidasi
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        /* Regular Single-Outlet POS Terminal Grid Layout */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 pb-24 lg:pb-0">
        {/* LEFT SECTION: PRODUCT CATALOG & BARCODE SEARCH (8 COLS) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3 sm:space-y-4">
          {/* Search & Barcode Fast Scanner Input */}
          <div className="relative">
            <SearchInput
              id="pos-search-input"
              ref={searchInputRef}
              value={searchQuery}
              onChange={(val) => setSearchQuery(val)}
              placeholder="Scan Barcode / Cari nama produk POS / SKU..."
            />
            <div className="absolute right-3 top-2.5 flex items-center gap-1.5 pointer-events-none text-slate-400">
              <Barcode className="w-4 h-4" />
              <span className="hidden sm:inline-block text-[10px] font-mono uppercase bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                Auto-Scan
              </span>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 no-scrollbar w-full max-w-full">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === null
                  ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Semua ({products.length})
            </button>
            {categories.map((cat) => {
              const catItemCount = products.filter((p) => p.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat.name} ({catItemCount})
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-28 sm:h-36 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse border border-slate-200 dark:border-slate-800" />
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
              {filteredProducts.map((prod) => {
                const hasModifiers = prod.modifierGroups && prod.modifierGroups.length > 0;
                const availableStock = Number(prod.stock || 0);
                const isOutOfStock = availableStock <= 0;

                return (
                  <div
                    key={prod.id}
                    onClick={() => handleProductCardClick(prod)}
                    className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border transition-all flex flex-col justify-between group relative overflow-hidden ${
                      isOutOfStock
                        ? 'bg-slate-50/80 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800/80 opacity-60 cursor-pointer hover:border-red-400/50'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-[#0093E5]/60 dark:hover:border-[#0093E5]/60 hover:shadow-md cursor-pointer'
                    }`}
                  >
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      {isOutOfStock ? (
                        <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 shadow-xs">
                          Habis
                        </span>
                      ) : hasModifiers ? (
                        <span className="inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 shadow-xs">
                          <Sparkles className="w-2.5 h-2.5" />
                          Varian
                        </span>
                      ) : null}
                    </div>

                    <div className="space-y-0.5 sm:space-y-1 pr-10 sm:pr-12">
                      {prod.sku && <p className="text-[9px] sm:text-[10px] font-mono text-slate-400 truncate">{prod.sku}</p>}
                      <h4
                        className={`font-extrabold text-[11px] sm:text-xs transition-colors line-clamp-2 leading-tight ${
                          isOutOfStock
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'text-slate-900 dark:text-white group-hover:text-[#0093E5]'
                        }`}
                      >
                        {prod.name}
                      </h4>
                    </div>

                    <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between mt-2 gap-1">
                      <span
                        className={`font-mono font-black text-xs sm:text-sm ${
                          isOutOfStock ? 'text-slate-400 line-through' : 'text-[#0093E5]'
                        }`}
                      >
                        Rp {Number(prod.price).toLocaleString('id-ID')}
                      </span>
                      <span
                        className={`text-[9px] sm:text-[10px] font-mono shrink-0 ${
                          isOutOfStock ? 'text-red-500 font-bold' : 'text-slate-400'
                        }`}
                      >
                        {prod.stock} {prod.unit || ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Package className="w-10 h-10 text-slate-400" />}
              title="Katalog Produk Tidak Ditemukan"
              description="Tidak ada produk aktif yang cocok dengan pencarian atau kategori ini."
            />
          )}
        </div>

        {/* RIGHT SECTION: CART, ORDER TYPE, DISCOUNTS & TOTAL (Desktop only) */}
        <div className="hidden lg:block lg:col-span-5 xl:col-span-4 space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            {renderCartContent(false)}
          </div>
        </div>
      </div>
      )}

      {/* MOBILE SLIDE-UP BOTTOM SHEET CART DRAWER */}
      {isMobileCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end lg:hidden animate-in fade-in duration-200">
          {/* Backdrop click to close */}
          <div className="flex-1" onClick={() => setIsMobileCartOpen(false)} />

          <div className="bg-white dark:bg-slate-900 rounded-t-3xl max-h-[90vh] flex flex-col shadow-2xl border-t border-slate-200 dark:border-slate-800 animate-in slide-in-from-bottom duration-200">
            {/* Drawer Grab Handle & Header */}
            <div className="pt-2.5 pb-2 px-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#0093E5]/10 border border-[#0093E5]/20 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4 text-[#0093E5]" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                      Keranjang Belanja
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium">
                      {totalCartItems} Item Dipilih
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
                  title="Tutup Keranjang"
                  aria-label="Tutup Keranjang"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Cart Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {renderCartContent(true)}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE STICKY FLOATING BOTTOM BAR */}
      {cart.length > 0 && !isMobileCartOpen && !isConsolidated && (
        <div className="fixed bottom-0 left-0 right-0 z-30 lg:hidden p-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-2xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom duration-200">
          <div
            className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0"
            onClick={() => setIsMobileCartOpen(true)}
          >
            <div className="relative shrink-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00507C] to-[#0093E5] flex items-center justify-center shadow-md">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 bg-rose-500 text-white text-[10px] font-black rounded-full shadow-xs">
                {totalCartItems}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Tagihan</p>
              <p className="text-sm font-black font-mono text-slate-900 dark:text-white truncate">
                Rp {totalAmount.toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          <Button
            onClick={() => setIsMobileCartOpen(true)}
            variant={!activeShift ? 'warning' : 'gradient-tenant'}
            size="sm"
            className="font-bold shrink-0 px-4 py-2.5 shadow-md flex items-center gap-1.5"
          >
            <span>Lihat Pesanan</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* MODAL: Kustomisasi Menu (Varian & Modifier) */}
      <Modal
        isOpen={Boolean(customizingProduct)}
        onClose={() => setCustomizingProduct(null)}
        title={
          <span className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" />
            Kustomisasi Menu: {customizingProduct?.name}
          </span>
        }
        size="md"
      >
        {customizingProduct && (
          <div className="space-y-4">
            <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20 text-xs flex justify-between items-center">
              <div>
                <span className="text-slate-500 block text-[10px]">Harga Dasar:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  Rp {Number(customizingProduct.price).toLocaleString('id-ID')}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block text-[10px]">Harga per Porsi:</span>
                <span className="font-mono font-extrabold text-[#0093E5] text-sm">
                  Rp {calculateCustomUnitPrice().toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {customizationError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{customizationError}</span>
              </div>
            )}

            {/* Modifier Groups Loop */}
            <div className="space-y-4 max-h-64 overflow-y-auto pr-1">
              {customizingProduct.modifierGroups?.map((group) => {
                const selectedOpts = selectedOptionMap[group.id] || [];
                return (
                  <div key={group.id} className="space-y-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between items-center text-xs font-bold">
                      <span className="text-slate-900 dark:text-white flex items-center gap-1.5">
                        {group.name}
                        {group.isRequired ? (
                          <span className="text-[10px] text-rose-500 font-normal">*Wajib</span>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-normal">(Opsional)</span>
                        )}
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {group.selectionType === 'SINGLE' ? 'Pilih 1' : 'Bisa Multi'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {group.options?.map((opt) => {
                        const isSelected = selectedOpts.some((o) => o.id === opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleOptionToggle(group, opt)}
                            className={`p-2 rounded-lg border text-left text-xs transition-all cursor-pointer flex justify-between items-center ${
                              isSelected
                                ? 'border-[#0093E5] bg-[#0093E5]/10 text-[#0093E5] font-bold'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="truncate pr-1">{opt.name}</span>
                            {Number(opt.priceDelta) > 0 ? (
                              <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 whitespace-nowrap">
                                +{Number(opt.priceDelta).toLocaleString('id-ID')}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-mono">+0</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Custom Notes */}
            <Input
              label="Catatan Khusus Porsi"
              placeholder="misal: Less ice, pisah boba..."
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              className="text-xs"
            />

            {/* Qty & Add Button */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl">
                <button
                  type="button"
                  onClick={() => setCustomQuantity(Math.max(1, customQuantity - 1))}
                  className="p-1 rounded hover:bg-white dark:hover:bg-slate-700"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono font-bold text-xs px-2">{customQuantity}</span>
                <button
                  type="button"
                  onClick={() => setCustomQuantity(customQuantity + 1)}
                  className="p-1 rounded hover:bg-white dark:hover:bg-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <Button
                variant="gradient-tenant"
                size="sm"
                onClick={handleConfirmCustomization}
                className="flex-1 font-bold"
              >
                Tambah ke Keranjang (Rp {(calculateCustomUnitPrice() * customQuantity).toLocaleString('id-ID')})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL: Checkout Pembayaran & Struk Thermal (58mm/80mm) */}
      <Modal
        isOpen={isPayModalOpen}
        onClose={() => {
          setIsPayModalOpen(false);
          setCompletedOrder(null);
        }}
        title={
          completedOrder ? (
            <span className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[#0093E5]" />
              Struk Transaksi Kasir #{completedOrder.orderNumber}
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#0093E5]" />
              Pembayaran Transaksi POS (F8)
            </span>
          )
        }
        size="md"
      >
        {completedOrder ? (
          <div className="space-y-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-emerald-700 dark:text-emerald-300 leading-tight">
                    Transaksi Selesai & Lunas!
                  </h4>
                  <p className="text-[10px] text-slate-500 font-mono">
                    #{completedOrder.orderNumber} • Total: Rp {Number(completedOrder.totalAmount).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            </div>

            {/* Thermal Receipt Print Component */}
            <PosThermalReceipt
              order={completedOrder}
              tenantName={tenantProfile?.name || 'Kopi Kenangan'}
              outletName={activeOutlet?.name || 'Cabang Utama'}
              outletAddress={activeOutlet?.address}
              outletPhone={activeOutlet?.phoneNumber}
              onClose={() => {
                setCompletedOrder(null);
                setIsPayModalOpen(false);
                setCashAmountInput('');
              }}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {payModalError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
                {payModalError}
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-center">
              <p className="text-xs text-slate-500">Total Tagihan:</p>
              <p className="font-mono font-black text-2xl text-[#0093E5]">
                Rp {totalAmount.toLocaleString('id-ID')}
              </p>
            </div>

            {/* Payment Mode Toggle: Single vs Split */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setPaymentMode('SINGLE')}
                className={`py-2 text-xs font-bold rounded-lg transition-all ${
                  paymentMode === 'SINGLE'
                    ? 'bg-white dark:bg-slate-900 text-[#0093E5] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Metode Tunggal
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode('SPLIT')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  paymentMode === 'SPLIT'
                    ? 'bg-white dark:bg-slate-900 text-[#0093E5] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Split Payment (Multi-Bayar)
              </button>
            </div>

            {paymentMode === 'SINGLE' ? (
              /* Single Payment Mode UI */
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'CASH', label: 'TUNAI', icon: DollarSign },
                    { id: 'QRIS', label: 'QRIS', icon: QrCode },
                    { id: 'TRANSFER', label: 'TRANSFER', icon: CreditCard },
                    ...(enableDebtPayment ? [{ id: 'DEBT', label: 'KASBON', icon: FileText }] : []),
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id as any)}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        paymentMethod === pm.id
                          ? 'border-[#0093E5] bg-[#0093E5]/10 text-[#0093E5]'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <pm.icon className="w-4 h-4" />
                      {pm.label}
                    </button>
                  ))}
                </div>

                {paymentMethod === 'CASH' && (
                  <div className="space-y-2 pt-1">
                    <Input
                      label="Uang Tunai Fisik Diterima (Rp)"
                      type="number"
                      required
                      placeholder="Masukkan nominal uang tunai..."
                      value={cashAmountInput}
                      onChange={(e) => setCashAmountInput(e.target.value === '' ? '' : Number(e.target.value))}
                    />

                    <div className="flex gap-2">
                      {[totalAmount, 50000, 100000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCashAmountInput(preset)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold hover:bg-slate-200 cursor-pointer"
                        >
                          Pas (Rp {preset.toLocaleString('id-ID')})
                        </button>
                      ))}
                    </div>

                    {cashReceived >= totalAmount && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold flex justify-between">
                        <span>Uang Kembalian:</span>
                        <span>Rp {changeAmount.toLocaleString('id-ID')}</span>
                      </div>
                    )}
                  </div>
                )}

                {paymentMethod === 'DEBT' && (
                  <div className="space-y-3 p-3 rounded-xl bg-rose-500/5 border border-rose-500/20">
                    {!selectedCustomer && (
                      <p className="text-xs text-rose-500 font-bold flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" /> Harap pilih Pelanggan Terdaftar terlebih dahulu!
                      </p>
                    )}

                    <Input
                      label="Tanggal Jatuh Tempo Pelunasan"
                      type="date"
                      required
                      value={dueDateInput}
                      onChange={(e) => setDueDateInput(e.target.value)}
                    />

                    <Input
                      label="Uang Muka / DP Awal (Rp, Opsional)"
                      type="number"
                      placeholder="0"
                      value={dpAmountInput}
                      onChange={(e) => setDpAmountInput(e.target.value === '' ? '' : Number(e.target.value))}
                    />
                  </div>
                )}
              </div>
            ) : (
              /* Split Payment Mode UI */
              <div className="space-y-3">
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {splitPayments.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                      <select
                        value={row.method}
                        onChange={(e) => handleUpdateSplitRow(idx, 'method', e.target.value)}
                        className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                      >
                        <option value="CASH">TUNAI</option>
                        <option value="QRIS">QRIS</option>
                        <option value="TRANSFER">TRANSFER</option>
                      </select>

                      <div className="flex-1">
                        <Input
                          type="number"
                          placeholder="Nominal Rp..."
                          value={row.amount || ''}
                          onChange={(e) => handleUpdateSplitRow(idx, 'amount', Number(e.target.value) || 0)}
                          className="text-xs font-mono font-bold"
                        />
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => handleFillRemainingSplit(idx)}
                        className="text-[10px] whitespace-nowrap"
                      >
                        Sisa
                      </Button>

                      {splitPayments.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSplitRow(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                    onClick={handleAddSplitRow}
                  >
                    + Tambah Metode Lain
                  </Button>

                  <div className="text-right text-xs font-mono">
                    <span className="text-slate-500">Terbayar: </span>
                    <strong className={totalSplitPaid >= totalAmount ? 'text-emerald-500' : 'text-rose-500'}>
                      Rp {totalSplitPaid.toLocaleString('id-ID')}
                    </strong>
                    {remainingSplitAmount > 0 && (
                      <span className="block text-[10px] text-amber-500">
                        (Kurang Rp {remainingSplitAmount.toLocaleString('id-ID')})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsPayModalOpen(false)}>
                Batal
              </Button>
              <Button
                variant="gradient-tenant"
                isLoading={isProcessingOrder}
                disabled={paymentMode === 'SPLIT' && totalSplitPaid < totalAmount}
                onClick={handleProcessPayment}
                className="font-bold"
              >
                Selesaikan Pembayaran (Enter)
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL: Antrean Gantung (Hold Cart Management) */}
      <Modal
        isOpen={isHeldCartsModalOpen}
        onClose={() => setIsHeldCartsModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <PauseCircle className="w-5 h-5 text-amber-500" />
            Daftar Antrean Transaksi Gantung ({heldCarts.length})
          </span>
        }
        size="md"
      >
        <div className="space-y-3">
          {heldCarts.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {heldCarts.map((h) => {
                const totalItemCount = h.cart.reduce((s, i) => s + i.quantity, 0);
                const hSubtotal = h.cart.reduce((s, i) => s + (i.unitPrice || i.product.price) * i.quantity, 0);
                return (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                          {h.referenceName}
                        </h4>
                        <Badge variant="warning" size="sm">
                          {h.orderType}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">
                        Waktu: {new Date(h.heldAt).toLocaleTimeString('id-ID')} • {totalItemCount} Item
                      </p>
                      <p className="text-xs font-mono font-bold text-[#0093E5]">
                        Rp {hSubtotal.toLocaleString('id-ID')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="gradient-tenant"
                        size="xs"
                        leftIcon={<PlayCircle className="w-3.5 h-3.5" />}
                        onClick={() => handleRecallCart(h.id)}
                      >
                        Lanjutkan
                      </Button>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => deleteHeldCart(h.id)}
                        className="text-rose-500 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-slate-400 text-xs italic">
              Tidak ada antrean gantung saat ini. Tekan F7 untuk menggantung keranjang belanja aktif.
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setIsHeldCartsModalOpen(false)}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Konfirmasi Simpan Antrean Gantung (Hold Cart) */}
      <Modal
        isOpen={isHoldConfirmModalOpen}
        onClose={() => setIsHoldConfirmModalOpen(false)}
        title="Simpan Antrean Keranjang (Hold Cart)"
        size="sm"
      >
        <form onSubmit={handleConfirmHoldCart} className="space-y-4">
          <Input
            label="Nama Referensi / Catatan Antrean"
            placeholder="misal: Mas Budi Kopi, Meja 03..."
            value={holdReferenceInput}
            onChange={(e) => setHoldReferenceInput(e.target.value)}
            required
            autoFocus
          />

          <p className="text-[11px] text-slate-500">
            Keranjang belanja saat ini akan disimpan sementara ke antrean gantung sehingga Anda dapat melayani pelanggan berikutnya.
          </p>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsHoldConfirmModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="warning" className="font-bold">
              Simpan Antrean (Enter)
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Panduan Shortcut Keyboard */}
      <Modal
        isOpen={isShortcutsHelpOpen}
        onClose={() => setIsShortcutsHelpOpen(false)}
        title="Panduan Cepat Shortcut Keyboard Kasir"
        size="sm"
      >
        <div className="space-y-2 text-xs font-mono">
          {[
            { key: 'F1', desc: 'Buka / Tutup panduan shortcut keyboard' },
            { key: 'F2', desc: 'Fokus instan ke kolom pencarian produk / scan barcode' },
            { key: 'F4', desc: 'Buka pemilih pelanggan terdaftar' },
            { key: 'F7', desc: 'Simpan antrean gantung (Hold) / Buka daftar antrean' },
            { key: 'F8', desc: 'Buka modal pembayaran transaksi (Checkout)' },
            { key: 'F9', desc: 'Kosongkan keranjang belanja aktif' },
            { key: 'ESC', desc: 'Tutup pop-up modal aktif' },
          ].map((item, idx) => (
            <div key={idx} className="flex justify-between items-center p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-extrabold text-[#0093E5]">
                {item.key}
              </span>
              <span className="text-slate-600 dark:text-slate-400 text-right">{item.desc}</span>
            </div>
          ))}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setIsShortcutsHelpOpen(false)}>
              Mengerti
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Diskon Manual */}
      <Modal
        isOpen={isDiscountModalOpen}
        onClose={() => setIsDiscountModalOpen(false)}
        title="Atur Diskon Manual Toko"
        size="sm"
      >
        <form onSubmit={handleApplyManualDiscount} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setManualDiscountType('FIXED')}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                manualDiscountType === 'FIXED'
                  ? 'border-[#0093E5] bg-[#0093E5]/10 text-[#0093E5]'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600'
              }`}
            >
              Nominal Tetap (Rp)
            </button>
            <button
              type="button"
              onClick={() => setManualDiscountType('PERCENTAGE')}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                manualDiscountType === 'PERCENTAGE'
                  ? 'border-[#0093E5] bg-[#0093E5]/10 text-[#0093E5]'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600'
              }`}
            >
              Persentase (%)
            </button>
          </div>

          <Input
            label={manualDiscountType === 'FIXED' ? 'Nominal Diskon (Rp)' : 'Persentase Diskon (%)'}
            type="number"
            required
            value={manualDiscountInput}
            onChange={(e) => setManualDiscountInput(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="0"
          />

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsDiscountModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant">
              Terapkan Diskon
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Tambah Pelanggan Baru Cepat */}
      <Modal
        isOpen={isAddCustModalOpen}
        onClose={() => setIsAddCustModalOpen(false)}
        title="Tambah Pelanggan Baru Cepat"
        size="sm"
      >
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <Input
            label="Nama Lengkap Pelanggan"
            required
            placeholder="misal: Budi Santoso"
            value={newCustName}
            onChange={(e) => setNewCustName(e.target.value)}
          />
          <Input
            label="Nomor WhatsApp / HP"
            placeholder="misal: 08123456789"
            value={newCustPhone}
            onChange={(e) => setNewCustPhone(e.target.value)}
          />
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsAddCustModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant">
              Simpan Pelanggan
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Peringatan Shift Belum Dibuka */}
      <Modal
        isOpen={isShiftRequiredModalOpen}
        onClose={() => setIsShiftRequiredModalOpen(false)}
        title="Shift Kasir Belum Dibuka"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs space-y-1">
            <p className="font-bold flex items-center gap-1">
              <AlertCircle className="w-4 h-4" /> Shift Kasir Wajib Dibuka:
            </p>
            <p className="text-[11px] leading-relaxed">
              Untuk integritas pembukuan kas fisik dan audit transaksi, kasir wajib membuka sesi shift dengan modal kas awal sebelum memulai transaksi penjualan.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsShiftRequiredModalOpen(false)}>
              Nanti Saja
            </Button>
            <Link href="/digipos/shifts">
              <Button variant="warning" size="sm" className="font-bold">
                Buka Shift Sekarang
              </Button>
            </Link>
          </div>
        </div>
      </Modal>

      {/* MODAL: Peringatan Stok Habis / Tidak Cukup */}
      <Modal
        isOpen={stockAlertModal.isOpen}
        onClose={() => setStockAlertModal({ ...stockAlertModal, isOpen: false })}
        title="Stok Produk Tidak Mencukupi"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{stockAlertModal.availableStock <= 0 ? 'Stok Barang Habis' : 'Melebihi Sisa Stok'}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              Produk <strong className="text-slate-900 dark:text-white font-bold">{stockAlertModal.productName}</strong>{' '}
              {stockAlertModal.availableStock <= 0 ? (
                <>saat ini <span className="font-bold text-rose-600">kosong (0)</span> di cabang outlet yang aktif.</>
              ) : (
                <>
                  hanya tersisa <strong className="text-[#0093E5] font-bold">{stockAlertModal.availableStock} unit</strong> di cabang ini, sementara Anda mencoba memasukkan total <strong className="text-rose-600 font-bold">{stockAlertModal.requestedQty} unit</strong> ke keranjang.
                </>
              )}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Silakan lakukan transfer stok antar-cabang melalui modul <strong className="text-slate-700 dark:text-slate-300">DigiStock</strong> atau restock terlebih dahulu.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStockAlertModal({ ...stockAlertModal, isOpen: false })}
            >
              Tutup
            </Button>
            <Link href="/digistock">
              <Button variant="gradient-tenant" size="sm" className="font-bold">
                Buka DigiStock
              </Button>
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
}
