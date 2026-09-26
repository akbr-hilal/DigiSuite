'use client';

import { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  User,
  Calendar,
  Terminal,
  RefreshCw,
  Search,
  Filter,
  Activity,
  Layers,
} from 'lucide-react';
import { superAdminApi } from '@/services/api/superadmin-api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function SuperAdminAuditLogs() {
  const [searchTerm, setSearchTerm] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAuditLogs = async () => {
    setIsLoading(true);
    try {
      const data = await superAdminApi.getAuditLogs();
      setAuditLogs(data || []);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      (log.action || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.userName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.tenantId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.ipAddress || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesModule =
      moduleFilter === 'ALL' || (log.moduleCode || '').toUpperCase() === moduleFilter;

    return matchesSearch && matchesModule;
  });

  const getActionBadgeColor = (action: string) => {
    const act = (action || '').toUpperCase();
    if (act.includes('DELETE')) return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
    if (act.includes('LOGIN')) return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
    if (act.includes('REGISTER')) return 'bg-sky-500/10 text-sky-600 border-sky-500/20';
    if (act.includes('PAYMENT') || act.includes('CHECKOUT')) return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
    if (act.includes('UPDATE') || act.includes('SYNC')) return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    return 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700';
  };

  return (
    <div className="space-y-6">
      {/* Header & PDP Badge */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-rose-500" />
            Audit Aktivitas Sistem (PDP Compliant)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pencatatan jejak audit aktivitas platform secara real-time dari database sesuai standar UU Perlindungan Data Pribadi (PDP).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-600 flex items-center gap-1.5 shadow-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>UU PDP Compliant Protected</span>
          </div>

          <button
            onClick={fetchAuditLogs}
            disabled={isLoading}
            className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl transition-all shadow-sm flex items-center gap-1.5 text-xs font-bold"
            title="Refresh Log Audit"
          >
            <RefreshCw className={`w-4 h-4 text-[#0093E5] ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Audit Log Table Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        {/* Filters Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/50 dark:bg-slate-950/50">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-rose-500" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              System Audit Logs
            </span>
            <span className="text-[11px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full font-mono font-bold">
              {filteredLogs.length} Records
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Module Filter */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 text-xs">
              <Layers className="w-3 h-3 text-slate-400" />
              <select
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-700 dark:text-slate-300 focus:outline-none text-xs cursor-pointer"
              >
                <option value="ALL">Semua Modul</option>
                <option value="SYSTEM">SYSTEM</option>
                <option value="AUTH">AUTH</option>
                <option value="IAM">IAM</option>
                <option value="TENANT">TENANT</option>
                <option value="SUBSCRIPTION">SUBSCRIPTION</option>
                <option value="DIGIPOS">DIGIPOS</option>
              </select>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Cari user, aksi, IP, detail..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:border-rose-500 text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100/70 dark:bg-slate-950 text-slate-500 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">Waktu (WIB)</th>
                <th className="p-4">Pengguna (User)</th>
                <th className="p-4">Tenant</th>
                <th className="p-4">Aksi Audit</th>
                <th className="p-4">Modul</th>
                <th className="p-4">IP Address</th>
                <th className="p-4">Rincian Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log: any, idx: number) => {
                  const timestamp = log.timestamp
                    ? new Date(log.timestamp).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'medium',
                      })
                    : '-';

                  return (
                    <tr
                      key={log.id || idx}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="p-4 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {timestamp}
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {log.userName || '-'}
                        </div>
                        {log.userRole && (
                          <div className="text-[10px] text-rose-500 font-mono font-bold">
                            {log.userRole}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                        {log.tenantId || '-'}
                      </td>
                      <td className="p-4">
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${getActionBadgeColor(
                            log.action
                          )}`}
                        >
                          {log.action || '-'}
                        </span>
                      </td>
                      <td className="p-4">
                        {log.moduleCode ? (
                          <span className="bg-[#0093E5]/10 text-[#0093E5] font-bold px-2 py-0.5 rounded text-[10px]">
                            {log.moduleCode}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">-</span>
                        )}
                      </td>
                      <td className="p-4 font-mono text-slate-500 text-[11px]">
                        {log.ipAddress || '-'}
                      </td>
                      <td className="p-4 text-slate-700 dark:text-slate-300 leading-relaxed text-[11px]">
                        {log.details || log.description || '-'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-xs text-slate-400">
                    <Activity className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                    <p className="font-bold text-slate-600 dark:text-slate-400">
                      Belum Ada Log Audit Aktivitas
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                      Aktivitas sistem, otentikasi pengguna, perubahan pengaturan, dan transaksi akan otomatis tercatat di sini.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
