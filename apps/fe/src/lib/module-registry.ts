import { ShoppingBag, Warehouse, Wallet, Users, FileText, Scale, UserCheck } from 'lucide-react';

export interface DigiModuleDefinition {
  code: string;
  name: string;
  subtitle?: string;
  description: string;
  iconName: string;
  href: string;
  allowedRoles: string[]; // Who inside the tenant can access
  colorGradient: string;
  isAvailable: boolean;
  badge?: string;
}

export const DIGI_SUITE_MODULES: DigiModuleDefinition[] = [
  {
    code: 'CASHDIGI',
    name: 'DigitaCash',
    description: 'Bot Pencatatan Keuangan WhatsApp, Ledger & OCR Nota AI',
    iconName: 'Wallet',
    href: '/cashdigi',
    allowedRoles: ['OWNER', 'ADMIN', 'FINANCE'],
    colorGradient: 'from-blue-500 to-cyan-700',
    isAvailable: true,
    badge: 'CORE SUITE',
  },
  {
    code: 'DIGIPOS',
    name: 'DigitaPoS',
    description: 'Sistem Kasir & Point of Sale Terintegrasi WhatsApp',
    iconName: 'ShoppingBag',
    href: '/digipos',
    allowedRoles: ['OWNER', 'ADMIN', 'KASIR'],
    colorGradient: 'from-emerald-500 to-teal-700',
    isAvailable: true,
    badge: 'CORE SUITE',
  },
  {
    code: 'DIGISTOCK',
    name: 'DigitaStock',
    description: 'Manajemen Stok Real-Time, Gudang & Multi-Cabang',
    iconName: 'Warehouse',
    href: '/digistock',
    allowedRoles: ['OWNER', 'ADMIN', 'GUDANG'],
    colorGradient: 'from-purple-500 to-indigo-700',
    isAvailable: true,
    badge: 'CORE SUITE',
  },
  // Plug-and-Play Future Modules
  {
    code: 'DIGICRM',
    name: 'DigitaCRM',
    description: 'Manajemen Pelanggan, Leads & WhatsApp Automation',
    iconName: 'Users',
    href: '/digicrm',
    allowedRoles: ['OWNER', 'ADMIN'],
    colorGradient: 'from-amber-500 to-orange-700',
    isAvailable: false, // Coming Soon
    badge: 'SEGERA HADIR',
  },
  {
    code: 'DIGITAX',
    name: 'DigitaTax',
    description: 'Perhitungan Pajak Bisnis & Integrasi E-Faktur',
    iconName: 'FileText',
    href: '/digitax',
    allowedRoles: ['OWNER', 'ADMIN', 'FINANCE'],
    colorGradient: 'from-rose-500 to-red-700',
    isAvailable: false,
    badge: 'SEGERA HADIR',
  },
  {
    code: 'DIGIHR',
    name: 'DigitaHR',
    description: 'Manajemen Karyawan, Payroll & Presensi',
    iconName: 'UserCheck',
    href: '/digihr',
    allowedRoles: ['OWNER', 'ADMIN'],
    colorGradient: 'from-sky-500 to-blue-700',
    isAvailable: false,
    badge: 'SEGERA HADIR',
  },
];
