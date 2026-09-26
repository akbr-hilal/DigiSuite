'use client';

import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertOctagon,
  Terminal,
  Activity,
  Lock,
  CheckCircle2,
  RefreshCw,
  ServerCrash,
  Briefcase,
  SlidersHorizontal,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { securityApi } from '@/services/api/security-api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard, Card } from '@/components/ui/card';
import {
  TableContainer,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TablePagination,
} from '@/components/ui/table';

function formatUnderscoreToText(str: string): string {
  if (!str) return '';
  return str
    .split('_')
    .map((word) => {
      if (['SQL', 'XSS', 'IP', 'URL', 'DDOS', 'AES', 'PDP'].includes(word.toUpperCase())) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export default function InternalSecurityMonitoringPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'SECURITY' | 'TECHNICAL' | 'BUSINESS'>('SECURITY');
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  // Pagination State for Threats & Errors Feed
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  const fetchSecuritySummary = async () => {
    setIsLoading(true);
    try {
      const summary = await securityApi.getSecuritySummary();
      setData(summary);
    } catch (err) {
      console.error('Failed to fetch security monitoring data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSecuritySummary();
    const interval = setInterval(fetchSecuritySummary, 10000); // Live poll every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const handleToggleResolve = async (logId: string) => {
    setResolvingId(logId);
    try {
      await securityApi.toggleResolveLog(logId);
      await fetchSecuritySummary();
    } catch (err) {
      console.error('Failed to toggle resolve log:', err);
    } finally {
      setResolvingId(null);
    }
  };

  const allLogs = data?.recentThreats || [];

  // Filter logs by active tab category
  const filteredLogs = allLogs.filter((log: any) => {
    const logCat = log.category || 'SECURITY';
    if (activeTab === 'SECURITY') return logCat === 'SECURITY';
    if (activeTab === 'TECHNICAL') return logCat === 'TECHNICAL';
    if (activeTab === 'BUSINESS') return logCat === 'BUSINESS';
    return true;
  });

  // Pagination calculation
  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

  return (
    <div className="space-y-8">
      {/* Security Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-900 via-slate-900 to-indigo-950 p-8 text-white shadow-xl border border-rose-500/30">
        <div className="relative z-10 space-y-2 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <Badge variant="danger" icon={<ShieldAlert className="w-3.5 h-3.5" />} className="mb-2">
              Live System & Business Observability Console
            </Badge>
            <h1 className="text-3xl font-black tracking-tight">
              Monitoring Keamanan, Error Teknis & Bisnis
            </h1>
            <p className="text-slate-300 text-xs max-w-2xl mt-1">
              Pemantauan otomatis ancaman siber, kegagalan sistem teknis (5xx/DB), serta kendala operasional bisnis tenant (stok habis, promo expired, selisih kasir) secara real-time.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            isLoading={isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={fetchSecuritySummary}
          >
            Refresh Live Data
          </Button>
        </div>
      </div>

      {/* Security & Error Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          icon={<ShieldCheck className="w-5 h-5 text-emerald-500" />}
          label="Skor Keamanan Sistem"
          value={<span className="text-emerald-500">{data?.overallSecurityScore ?? 100} / 100</span>}
          trend="TERPROTEKSI PENUH"
          isPositive={true}
        />

        <StatCard
          icon={<ShieldAlert className="w-5 h-5 text-rose-500" />}
          label="Ancaman Keamanan (Cyber)"
          value={`${data?.categoryMetrics?.securityThreats ?? data?.totalThreatsBlocked ?? 0} Kejadian`}
          trend="DDoS, SQLi, XSS, Brute Force"
          isPositive={false}
        />

        <StatCard
          icon={<ServerCrash className="w-5 h-5 text-amber-500" />}
          label="Error Teknis Sistem (5xx)"
          value={`${data?.categoryMetrics?.technicalErrors ?? 0} Kejadian`}
          trend="Database Timeout & Gateway Failures"
          isPositive={false}
        />

        <StatCard
          icon={<Briefcase className="w-5 h-5 text-blue-500" />}
          label="Error Bisnis & Operasional"
          value={`${data?.categoryMetrics?.businessErrors ?? 0} Kejadian`}
          trend="Stok Habis, Shift Selisih, Promo Invalid"
          isPositive={true}
        />
      </div>

      {/* Interactive Monitoring Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => {
            setActiveTab('SECURITY');
            setCurrentPage(1);
          }}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'SECURITY'
              ? 'bg-rose-600 text-white shadow-md'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Ancaman Keamanan Sistem ({data?.categoryMetrics?.securityThreats ?? 0})
        </button>

        <button
          onClick={() => {
            setActiveTab('TECHNICAL');
            setCurrentPage(1);
          }}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'TECHNICAL'
              ? 'bg-amber-600 text-white shadow-md'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <ServerCrash className="w-4 h-4" />
          Error Teknis Sistem (5xx/DB) ({data?.categoryMetrics?.technicalErrors ?? 0})
        </button>

        <button
          onClick={() => {
            setActiveTab('BUSINESS');
            setCurrentPage(1);
          }}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'BUSINESS'
              ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Error Bisnis & Operasional ({data?.categoryMetrics?.businessErrors ?? 0})
        </button>
      </div>

      {/* Real-Time Cyber & System Feed Table */}
      <TableContainer>
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#0093E5]" />
            {activeTab === 'SECURITY' && 'Log Ancaman Siber Terdeteksi (Cyber Threat Feed)'}
            {activeTab === 'TECHNICAL' && 'Log Error Teknis & Kegagalan Sistem Server (System Crash Log)'}
            {activeTab === 'BUSINESS' && 'Log Error Bisnis & Kendala Operasional Tenant (Business Rule Log)'}
          </h3>
          <Badge variant={activeTab === 'SECURITY' ? 'danger' : activeTab === 'TECHNICAL' ? 'warning' : 'info'} className="font-mono">
            OBSERVABILITY: ACTIVE
          </Badge>
        </div>

        <Table>
          <TableHeader>
            <tr>
              <TableHead>Waktu</TableHead>
              <TableHead>IP / Pengguna</TableHead>
              <TableHead>Kategori / Tipe</TableHead>
              <TableHead>Endpoint / URL Target</TableHead>
              <TableHead>Detail Pesan Exception</TableHead>
              <TableHead className="text-right">Status & Action Tim Teknis</TableHead>
            </tr>
          </TableHeader>
          <TableBody className="font-mono">
            {paginatedLogs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="p-8 text-center text-slate-400 italic font-sans">
                  Belum ada log {activeTab.toLowerCase()} baru terdeteksi. Sistem berjalan normal dan lancar.
                </TableCell>
              </TableRow>
            ) : (
              paginatedLogs.map((log: any, idx: number) => {
                const isResolved = Boolean(log.isResolved);

                return (
                  <TableRow key={log.id || idx} className={isResolved ? 'opacity-60 bg-slate-50/50 dark:bg-slate-900/40' : ''}>
                    <TableCell className="text-slate-400 font-mono text-xs">
                      {log.timestamp ? new Date(log.timestamp).toLocaleTimeString('id-ID') : 'Baru saja'}
                    </TableCell>
                    <TableCell className="font-bold text-slate-900 dark:text-slate-100 font-mono text-xs">
                      {log.ip}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={log.severity === 'CRITICAL' ? 'danger' : log.severity === 'HIGH' ? 'warning' : 'info'}
                        size="sm"
                        className="font-sans"
                      >
                        {formatUnderscoreToText(log.type || log.category)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-700 dark:text-slate-300 font-mono text-xs max-w-xs truncate">
                      {log.url}
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-400 font-sans text-xs max-w-sm truncate">
                      <span title={log.details}>{log.details || 'Aktivitas error tercatat.'}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant={isResolved ? 'outline' : 'secondary'}
                        size="xs"
                        isLoading={resolvingId === log.id}
                        leftIcon={isResolved ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> : <XCircle className="w-3.5 h-3.5 text-amber-500" />}
                        onClick={() => handleToggleResolve(log.id)}
                      >
                        {isResolved ? 'Resolved' : 'Mark Resolved'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <TablePagination
          currentPage={validCurrentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={(page) => setCurrentPage(page)}
          onItemsPerPageChange={(limit) => {
            setItemsPerPage(limit);
            setCurrentPage(1);
          }}
        />
      </TableContainer>

      {/* Module Security & Health Check Card */}
      <Card>
        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-[#0093E5]" /> Status Kesehatan & Integritas Modul Product
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(data?.moduleSecurityHealth || [
            { code: 'DIGIPOS', name: 'DigiPoS (Kasir WA)', status: 'SECURE', vulnerabilities: 0 },
            { code: 'DIGISTOCK', name: 'DigiStock (Inventory)', status: 'SECURE', vulnerabilities: 0 },
            { code: 'CASHDIGI', name: 'CashDigi (Keuangan)', status: 'SECURE', vulnerabilities: 0 },
          ]).map((m: any) => (
            <div key={m.code} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-slate-900 dark:text-white">{m.name}</span>
                <span className="text-emerald-500 font-mono">100/100</span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">0 Known Vulnerabilities • Active Monitoring</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
