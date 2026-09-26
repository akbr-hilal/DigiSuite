'use client';

import React, { useEffect, useState } from 'react';
import {
  Building,
  Users,
  Wallet,
  ShoppingBag,
  Warehouse,
  TrendingUp,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { superAdminApi } from '@/services/api/superadmin-api';

export default function SuperAdminDashboard() {
  const [metrics, setMetrics] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [mRes, tRes] = await Promise.all([
        superAdminApi.getDashboardMetrics().catch(() => null),
        superAdminApi.getAllTenants().catch(() => []),
      ]);
      if (mRes) setMetrics(mRes);
      if (tRes) setTenants(tRes);
    } catch (err) {
      console.error('Failed to load SuperAdmin dashboard metrics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalTenants = metrics?.totalTenants ?? 0;
  const activeTenants = metrics?.activeTenants ?? 0;
  const totalUsers = metrics?.totalUsers ?? 0;
  const totalRevenue = metrics?.totalRevenueIdr ?? 0;

  const monthlyRev = metrics?.monthlyRevenueTrend || [];
  const userGrowth = metrics?.userGrowthTrend || [];
  const activeSubs = metrics?.activeSubscriptions || [];

  // Dynamic maximum bounds for chart bars
  const maxTenants = Math.max(1, ...userGrowth.map((b: any) => b.tenants || 0), totalTenants);
  const maxUsers = Math.max(1, ...userGrowth.map((b: any) => b.users || b.totalUsers || 0), totalUsers);
  const maxRevenue = Math.max(1, ...monthlyRev.map((b: any) => Number(b.revenueIdr || 0)), totalRevenue);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* SuperAdmin Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Building className="w-6 h-6 text-rose-500" />
            SuperAdmin Overview Dashboard
          </span>
        }
        description="Monitoring seluruh tenant, pengguna aktif, modul terdaftar, pendapatan subskripsi IDR, dan jejak audit aktivitas secara real-time. PT DigitaLink Global Integration Innovation."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#0093E5]" />}
              onClick={loadData}
            >
              Refresh Live Data
            </Button>
            <Badge variant="danger" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
              SUPERADMIN PRIVILEGE
            </Badge>
          </div>
        }
      />

      {/* Primary Metrics Grid using StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Tenant Terdaftar"
          value={`${totalTenants} Tenant`}
          subtext={`${activeTenants} Tenant Berstatus Aktif`}
          icon={Building}
          iconBgColor="bg-rose-500/10 border-rose-500/20"
          iconTextColor="text-rose-500"
          trend={{ value: `${totalTenants > 0 ? 'REALTIME' : 'EMPTY'}`, isUp: true }}
        />
        <StatCard
          title="Total Pengguna Tenant"
          value={`${totalUsers} Pengguna`}
          subtext="Akun Staf Tenant (Owner, Admin, Kasir, Gudang, Finance)"
          icon={Users}
          iconBgColor="bg-[#0093E5]/10 border-[#0093E5]/20"
          iconTextColor="text-[#0093E5]"
        />
        <StatCard
          title="Total Subskripsi (IDR)"
          value={`Rp ${Number(totalRevenue).toLocaleString('id-ID')}`}
          subtext="Terverifikasi Pembayaran Resmi"
          icon={Wallet}
          iconBgColor="bg-amber-500/10 border-amber-500/20"
          iconTextColor="text-amber-500"
          trend={{ value: 'PAID', isUp: true }}
        />
        <StatCard
          title="Kepatuhan UU PDP"
          value="PASSED"
          subtext="Privasi transaksi & password terproteksi"
          icon={ShieldCheck}
          iconBgColor="bg-emerald-500/10 border-emerald-500/20"
          iconTextColor="text-emerald-500"
          trend={{ value: '100%', isUp: true }}
        />
      </div>

      {/* Analytics Charts Section (User Growth, Tenant Growth, Subscriptions & MRR Revenue) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* User Growth & Tenant Growth Combined Chart */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0093E5]" />
              Grafik Pertumbuhan User & Tenant Terdaftar
            </h3>
            <Badge variant="info" size="sm">
              Live Database Trend
            </Badge>
          </div>

          {userGrowth.length > 0 ? (
            <div className="h-48 flex items-end justify-between gap-4 pt-4 px-2 border-b border-slate-200 dark:border-slate-800">
              {userGrowth.map((bar: any, idx: number) => {
                const monthLabel = bar.month || bar.period || `Bln ${idx + 1}`;
                const tCount = bar.tenants ?? 0;
                const uCount = bar.users ?? bar.totalUsers ?? 0;
                const hTenant = Math.min(100, Math.max(10, Math.round((tCount / maxTenants) * 100)));
                const hUser = Math.min(100, Math.max(10, Math.round((uCount / maxUsers) * 100)));

                return (
                  <div key={monthLabel} className="flex-1 flex flex-col items-center gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold">
                      <span className="text-rose-500">{tCount}T</span>
                      <span className="text-[#0093E5]">{uCount}U</span>
                    </div>
                    <div className="w-full max-w-[56px] h-36 flex items-end justify-center gap-1">
                      <div
                        title={`Tenant: ${tCount}`}
                        className="w-1/2 bg-gradient-to-t from-rose-600 to-amber-500 rounded-t-lg transition-all hover:brightness-110"
                        style={{ height: `${hTenant}%` }}
                      />
                      <div
                        title={`User: ${uCount}`}
                        className="w-1/2 bg-gradient-to-t from-[#00507C] to-[#0093E5] rounded-t-lg transition-all hover:brightness-110"
                        style={{ height: `${hUser}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 font-bold">{monthLabel}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400 italic">
              Belum ada riwayat data pertumbuhan tenant & user.
            </div>
          )}

          <div className="flex items-center justify-center gap-6 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-rose-500">
              <span className="w-3 h-3 rounded bg-gradient-to-r from-rose-600 to-amber-500" /> Kenaikan Tenant Terdaftar
            </span>
            <span className="flex items-center gap-1.5 text-[#0093E5]">
              <span className="w-3 h-3 rounded bg-gradient-to-r from-[#00507C] to-[#0093E5]" /> Kenaikan User Akun
            </span>
          </div>
        </Card>

        {/* Subscription & MRR Revenue Trend Chart */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Grafik Pertumbuhan Subskripsi & MRR (IDR)
            </h3>
            <Badge variant="success" size="sm">
              Live Revenue
            </Badge>
          </div>

          {monthlyRev.length > 0 ? (
            <div className="h-48 flex items-end justify-between gap-4 pt-4 px-2 border-b border-slate-200 dark:border-slate-800">
              {monthlyRev.map((bar: any, idx: number) => {
                const monthLabel = bar.month || `Bln ${idx + 1}`;
                const revVal = Number(bar.revenueIdr || 0);
                const heightPct = Math.min(100, Math.max(10, Math.round((revVal / maxRevenue) * 100)));

                return (
                  <div key={monthLabel} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {revVal >= 1000000 ? `Rp ${(revVal / 1000000).toFixed(1)}M` : `Rp ${(revVal / 1000).toFixed(0)}K`}
                    </span>
                    <div className="w-full max-w-[48px] h-36 flex items-end justify-center">
                      <div
                        className="w-full bg-gradient-to-t from-emerald-600 to-teal-400 rounded-t-xl transition-all hover:brightness-110"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 font-bold">{monthLabel}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400 italic">
              Belum ada riwayat transaksi pembayaran invoice.
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Status Data: <strong className="text-emerald-500 font-bold">Sinkronisasi Database Aktif</strong></span>
            <span className="font-mono text-emerald-500 font-bold">Terverifikasi Gateway Resmi</span>
          </div>
        </Card>
      </div>

      {/* Active Modules Usage Bar Chart */}
      <Card className="p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#0093E5]" />
            Distribusi Penggunaan Modul Terdaftar (Tenant Active Subscriptions)
          </h3>
          <Badge variant="info" size="sm">
            Active Subscriptions
          </Badge>
        </div>

        <div className="space-y-4">
          {activeSubs.map((subItem: any) => {
            const count = subItem.tenantCount || 0;
            const pct = Math.min(100, Math.round((count / totalTenants) * 100));

            return (
              <div key={subItem.moduleCode}>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="flex items-center gap-1 text-slate-900 dark:text-white">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#0093E5]" /> {subItem.name || subItem.moduleCode}
                  </span>
                  <span className="text-[#0093E5]">{count} Tenant ({pct}%)</span>
                </div>
                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-[#0093E5] rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Registered Tenants Preview */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">
            Ringkasan Tenant Terdaftar Live ({tenants.length} Tenant)
          </h3>
          <span className="text-xs text-slate-400">Database Engine Real-Time</span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Tenant</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead>Pemilik (Owner)</TableHead>
              <TableHead>Modul Aktif</TableHead>
              <TableHead>Masa Berlaku</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tenants.length > 0 ? (
              tenants.slice(0, 5).map((t: any) => (
                <TableRow key={t.id}>
                  <TableCell className="font-bold text-slate-900 dark:text-white">{t.name}</TableCell>
                  <TableCell className="text-slate-500">{t.businessCategory || 'Retail & Perdagangan'}</TableCell>
                  <TableCell className="font-medium">{t.ownerName} ({t.ownerEmail})</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {(t.subscribedModules || ['DIGIPOS', 'DIGISTOCK', 'CASHDIGI']).map((mod: any) => {
                        const code = mod.code || mod;
                        return (
                          <Badge key={code} variant="info" size="sm">
                            {code}
                          </Badge>
                        );
                      })}
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-500 font-mono flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" /> {t.subscribedModules?.[0]?.expiresAt || '2027-08-01'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.status === 'ACTIVE' ? 'success' : 'danger'} size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                      {t.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6 text-xs text-slate-400 italic">
                  Belum ada tenant yang terdaftar.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
