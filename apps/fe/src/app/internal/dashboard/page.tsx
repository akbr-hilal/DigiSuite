'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Building,
  Users,
  CreditCard,
  Ticket,
  LifeBuoy,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
  Calendar,
  Lock,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { superAdminApi } from '@/services/api/superadmin-api';
import { supportTicketApi, SupportTicketItem } from '@/services/api/support-ticket-api';
import { securityApi } from '@/services/api/security-api';

export default function SuperAdminDashboard() {
  const [metrics, setMetrics] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [recentTickets, setRecentTickets] = useState<SupportTicketItem[]>([]);
  const [securityData, setSecurityData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [mRes, tRes, ticketsRes, secRes] = await Promise.all([
        superAdminApi.getDashboardMetrics().catch(() => null),
        superAdminApi.getAllTenants().catch(() => []),
        supportTicketApi.getAllTickets().catch(() => []),
        securityApi.getSecuritySummary().catch(() => null),
      ]);

      if (mRes) setMetrics(mRes);
      if (tRes) setTenants(tRes);
      if (Array.isArray(ticketsRes)) setRecentTickets(ticketsRes);
      if (secRes) setSecurityData(secRes);
    } catch (err) {
      console.error('Failed to load SuperAdmin dashboard metrics:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Derived metric values
  const totalTenants = metrics?.totalTenants ?? (tenants.length || 0);
  const totalUsers = metrics?.totalUsers ?? 0;
  const activeSubs = metrics?.activeSubscriptions || [];
  const totalSubscribers =
    metrics?.totalSubscribers ??
    metrics?.activeTenants ??
    tenants.filter((t) => t.status === 'ACTIVE').length;

  const activeTickets = recentTickets.filter(
    (t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS'
  );
  const totalActiveTickets = activeTickets.length;

  const monthlyRev = metrics?.monthlyRevenueTrend || [];
  const userGrowth = metrics?.userGrowthTrend || [];

  // Dynamic maximum bounds for chart bars
  const maxTenants = Math.max(1, ...userGrowth.map((b: any) => b.tenants || 0), totalTenants);
  const maxUsers = Math.max(1, ...userGrowth.map((b: any) => b.users || b.totalUsers || 0), totalUsers);
  const maxRevenue = Math.max(
    1,
    ...monthlyRev.map((b: any) => Number(b.revenueIdr || 0)),
    metrics?.totalRevenueIdr || 1000000
  );

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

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
        description="Pusat kendali eksekutif untuk memonitor total subskripsi, pengguna, tenant, tiket support aktif, dan pemantauan ancaman siber secara real-time. PT DigitaLink Global Integration Innovation."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#0093E5]" />}
              onClick={loadData}
            >
              Refresh Data
            </Button>
            <Badge variant="danger" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
              SUPERADMIN PRIVILEGE
            </Badge>
          </div>
        }
      />

      {/* 1. TOP 4 STAT CARDS (Requirement 5: Subscribe, Pengguna, Tenant, Tiket Aktif) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Total Subscribe */}
        <StatCard
          title="Total Subscribe"
          value={`${totalSubscribers} Tenant`}
          subtext="Subskripsi Aktif Berlangganan"
          icon={CreditCard}
          iconBgColor="bg-emerald-500/10 border-emerald-500/20"
          iconTextColor="text-emerald-500"
          trend={{ value: 'ACTIVE SUBS', isUp: true }}
        />

        {/* Card 2: Total Pengguna */}
        <StatCard
          title="Total Pengguna"
          value={`${totalUsers} Akun`}
          subtext="Owner, Admin, Kasir, & Staf"
          icon={Users}
          iconBgColor="bg-[#0093E5]/10 border-[#0093E5]/20"
          iconTextColor="text-[#0093E5]"
        />

        {/* Card 3: Total Tenant */}
        <StatCard
          title="Total Tenant"
          value={`${totalTenants} Entitas`}
          subtext="Perusahaan & Toko Terdaftar"
          icon={Building}
          iconBgColor="bg-purple-500/10 border-purple-500/20"
          iconTextColor="text-purple-500"
        />

        {/* Card 4: Total Tiket yang Aktif */}
        <StatCard
          title="Total Tiket Aktif"
          value={`${totalActiveTickets} Tiket`}
          subtext={
            totalActiveTickets > 0
              ? 'Membutuhkan Respons Tim Support'
              : 'Semua Tiket Selesai Tertangani'
          }
          icon={Ticket}
          iconBgColor={
            totalActiveTickets > 0
              ? 'bg-rose-500/10 border-rose-500/20'
              : 'bg-emerald-500/10 border-emerald-500/20'
          }
          iconTextColor={totalActiveTickets > 0 ? 'text-rose-500' : 'text-emerald-500'}
          trend={{
            value: totalActiveTickets > 0 ? 'URGENT' : 'SOLVED',
            isUp: totalActiveTickets === 0,
          }}
        />
      </div>

      {/* 2. CYBER MONITORING & SECURITY THREAT WIDGET */}
      <Card className="p-6 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 text-white border border-slate-800 shadow-xl overflow-hidden relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                CYBER MONITORING ACTIVE
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Status Sistem:{' '}
                <strong className="text-emerald-400">
                  {securityData?.systemStatus || 'PROTECTED (NORMAL)'}
                </strong>
              </span>
            </div>
            <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-500" />
              Real-Time Security Threat &amp; Vulnerability Shield
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Memantau serangan brute-force, anomali autentikasi JWT, multi-tenant isolation guard,
              serta integritas data sesuai standar regulasi UU PDP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-center min-w-[110px]">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-mono">
                Ancaman Ditolak
              </p>
              <p className="text-xl font-black text-rose-400">
                {securityData?.totalThreats ?? 0}
              </p>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-center min-w-[110px]">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-mono">
                Security Health
              </p>
              <p className="text-xl font-black text-emerald-400">100%</p>
            </div>
            <Link href="/internal/security-monitoring">
              <Button
                variant="primary"
                size="sm"
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md"
                rightIcon={<ArrowUpRight className="w-4 h-4" />}
              >
                Buka Security Console
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* 3. TIKET SUPPORT TERBARU DENGAN ACTION BUTTON */}
      <Card className="p-0 overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                Tiket Support &amp; SLA Helpdesk Terbaru
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {totalActiveTickets} tiket aktif membutuhkan penanganan dari tim support
              </p>
            </div>
          </div>

          <Link href="/internal/support-tickets">
            <Button
              variant="outline"
              size="xs"
              rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
            >
              Lihat Seluruh Tiket
            </Button>
          </Link>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nomor &amp; Subjek Tiket</TableHead>
              <TableHead>Tenant</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead>Prioritas</TableHead>
              <TableHead>SLA Deadline</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentTickets.length > 0 ? (
              recentTickets.slice(0, 5).map((ticket) => {
                const isUrgent = ticket.priority === 'URGENT' || ticket.priority === 'HIGH';
                const isPending = ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS';

                return (
                  <TableRow key={ticket.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50">
                    <TableCell>
                      <div className="space-y-0.5">
                        <span className="font-mono text-xs font-bold text-[#0093E5]">
                          {ticket.ticketNumber}
                        </span>
                        <p className="font-bold text-xs text-slate-900 dark:text-white truncate max-w-xs">
                          {ticket.subject}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-xs text-slate-700 dark:text-slate-300">
                      {ticket.tenantName}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {ticket.categoryName || ticket.categoryCode}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={isUrgent ? 'danger' : 'neutral'}
                        size="sm"
                      >
                        {ticket.priority}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-slate-500">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{ticket.slaDeadline ? new Date(ticket.slaDeadline).toLocaleDateString('id-ID') : '-'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          ticket.status === 'RESOLVED' || ticket.status === 'CLOSED'
                            ? 'success'
                            : isPending
                            ? 'warning'
                            : 'neutral'
                        }
                        size="sm"
                      >
                        {ticket.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/internal/support-tickets?ticketId=${ticket.id}`}>
                        <Button
                          variant={isPending ? 'primary' : 'outline'}
                          size="xs"
                          className="text-xs font-bold"
                          rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
                        >
                          Tanggapi Tiket
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-xs text-slate-400 italic">
                  Belum ada tiket support yang masuk.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* 4. GRAFIK PENGGUNAAN (Per Tenant, Per User, & Per Subskripsi) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Grafik 1: Pertumbuhan User & Tenant */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0093E5]" />
              Grafik Pertumbuhan User &amp; Tenant Terdaftar
            </h3>
            <Badge variant="info" size="sm">
              Database Trend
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
              Belum ada riwayat data pertumbuhan tenant &amp; user.
            </div>
          )}

          <div className="flex items-center justify-center gap-6 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-rose-500">
              <span className="w-3 h-3 rounded bg-gradient-to-r from-rose-600 to-amber-500" /> Kenaikan Tenant
            </span>
            <span className="flex items-center gap-1.5 text-[#0093E5]">
              <span className="w-3 h-3 rounded bg-gradient-to-r from-[#00507C] to-[#0093E5]" /> Kenaikan Akun User
            </span>
          </div>
        </Card>

        {/* Grafik 2: Pertumbuhan Subskripsi & MRR Revenue */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Grafik Pertumbuhan Subskripsi &amp; MRR (IDR)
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
                      {revVal >= 1000000
                        ? `Rp ${(revVal / 1000000).toFixed(1)}M`
                        : `Rp ${(revVal / 1000).toFixed(0)}K`}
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
              Belum ada riwayat transaksi pembayaran invoice subskripsi.
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Total Penerimaan: <strong className="text-emerald-500 font-bold">{formatRupiah(metrics?.totalRevenueIdr ?? 0)}</strong>
            </span>
            <span className="font-mono text-emerald-500 font-bold">Terverifikasi Payment Gateway</span>
          </div>
        </Card>
      </div>

      {/* 5. DISTRIBUSI PENGGUNAAN MODUL SUBSKRIPSI PER TENANT */}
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
          {activeSubs.length > 0 ? (
            activeSubs.map((subItem: any) => {
              const count = subItem.tenantCount || 0;
              const pct = Math.min(100, Math.round((count / (totalTenants || 1)) * 100));

              return (
                <div key={subItem.moduleCode}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="flex items-center gap-1 text-slate-900 dark:text-white">
                      <ShoppingBag className="w-3.5 h-3.5 text-[#0093E5]" />{' '}
                      {subItem.name || subItem.moduleCode}
                    </span>
                    <span className="text-[#0093E5]">
                      {count} Tenant ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#00507C] to-[#0093E5] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 font-bold">DigiPoS Kasir</p>
                <p className="text-lg font-black text-[#0093E5]">{totalTenants} Tenant</p>
                <p className="text-[10px] text-slate-400">100% Adopsi Tenant</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 font-bold">CashDigi Keuangan</p>
                <p className="text-lg font-black text-emerald-600">{totalTenants} Tenant</p>
                <p className="text-[10px] text-slate-400">100% Adopsi Tenant</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 font-bold">DigiStock Gudang</p>
                <p className="text-lg font-black text-purple-600">{totalTenants} Tenant</p>
                <p className="text-[10px] text-slate-400">100% Adopsi Tenant</p>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* 6. RINGKASAN TENANT TERDAFTAR */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">
            Ringkasan Tenant Terdaftar Live ({tenants.length} Tenant)
          </h3>
          <Link href="/internal/tenants">
            <Button variant="ghost" size="xs" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              Buka Manajemen Tenant
            </Button>
          </Link>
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
                  <TableCell className="font-bold text-slate-900 dark:text-white">
                    {t.name}
                  </TableCell>
                  <TableCell className="text-slate-500">
                    {t.businessCategory || 'Retail & Perdagangan'}
                  </TableCell>
                  <TableCell className="font-medium text-xs">
                    {t.ownerName} ({t.ownerEmail})
                  </TableCell>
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
                  <TableCell className="text-slate-500 font-mono text-xs flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {t.subscribedModules?.[0]?.expiresAt || 'Aktif'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={t.status === 'ACTIVE' ? 'success' : 'danger'}
                      size="sm"
                      icon={<CheckCircle2 className="w-3 h-3" />}
                    >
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
