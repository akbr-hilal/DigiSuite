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
    name: 'DigitaCust',
    description: 'Database member pelanggan, broadcast promo WhatsApp, & program poin belanja.',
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
    description: 'Kalkulasi otomatis PPh/PPN transaksi usaha & laporan perpajakan terstandar.',
    iconName: 'FileText',
    href: '/digitax',
    allowedRoles: ['OWNER', 'ADMIN', 'FINANCE'],
    colorGradient: 'from-rose-500 to-red-700',
    isAvailable: false,
    badge: 'SEGERA HADIR',
  },
  {
    code: 'DIGIHR',
    name: 'DigitaStaff',
    description: 'Absensi digital staf toko, pembagian shift kerja, & slip gaji (payroll).',
    iconName: 'UserCheck',
    href: '/digihr',
    allowedRoles: ['OWNER', 'ADMIN'],
    colorGradient: 'from-sky-500 to-blue-700',
    isAvailable: false,
    badge: 'SEGERA HADIR',
  },
];
