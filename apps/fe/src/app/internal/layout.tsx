"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AuthGuard } from "@/components/auth/auth-guard";
import { useInternalAuthStore } from "@/store/internal-auth-store";
import { authApi } from "@/services/api/auth-api";
import {
  LayoutDashboard,
  Building,
  FileText,
  ShieldAlert,
  Settings,
  ShieldCheck,
  User,
  Users,
  LogOut,
  Tag,
  CreditCard,
  Ticket,
  Package,
  LifeBuoy,
  MessageSquare,
  Activity,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";

export default function InternalSuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { internalUser, internalRefreshToken, logoutInternal } =
    useInternalAuthStore();

  const [isCollapsed, setIsCollapsed] = useState(false);

  // Restore Sidebar Collapsed state from localStorage
  useEffect(() => {
    try {
      const saved =
        localStorage.getItem("digitasuite_sidebar_collapsed_internal") ||
        localStorage.getItem("digisuite_sidebar_collapsed_internal");
      if (saved !== null) {
        setIsCollapsed(saved === "true");
      }
    } catch (_) {}
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(
          "digitasuite_sidebar_collapsed_internal",
          String(next)
        );
      } catch (_) {}
      return next;
    });
  };

  // Exclude navbar/sidebar layout if on dedicated SuperAdmin login page
  if (pathname === "/internal/login") {
    return <AuthGuard>{children}</AuthGuard>;
  }

  const handleInternalLogout = async () => {
    try {
      if (internalRefreshToken) {
        await authApi.logout(internalRefreshToken);
      }
    } catch (err) {
      console.error("Failed to call internal logout API:", err);
    } finally {
      logoutInternal();
      router.push("/internal/login");
    }
  };

  const navGroups = [
    {
      groupLabel: null, // Top-level
      items: [
        {
          href: "/internal/dashboard",
          label: "Ringkasan Dashboard",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      groupLabel: "SUPPORT & MONITORING",
      items: [
        {
          href: "/internal/security-monitoring",
          label: "Cyber Threat & Monitoring",
          icon: ShieldAlert,
        },
        {
          href: "/internal/support-tickets",
          label: "Tiket Support & SLA (Helpdesk)",
          icon: LifeBuoy,
        },
        {
          href: "/internal/notification-templates",
          label: "Templat Notifikasi & WA",
          icon: MessageSquare,
        },
        {
          href: "/internal/invoices",
          label: "Invoice Subskripsi (IDR)",
          icon: FileText,
        },
        {
          href: "/internal/audit-logs",
          label: "Audit Logs Aktivitas",
          icon: Activity,
        },
      ],
    },
    {
      groupLabel: "MASTER DATA SUITE",
      items: [
        {
          href: "/internal/tenants",
          label: "Daftar Tenant & Owner",
          icon: Building,
        },
        {
          href: "/internal/module-catalog",
          label: "Katalog Modul & Flags",
          icon: Package,
        },
        {
          href: "/internal/subscription-plans",
          label: "Paket & Tier Subskripsi",
          icon: CreditCard,
        },
        {
          href: "/internal/promo-coupons",
          label: "Kode Promo & Voucher",
          icon: Ticket,
        },
        {
          href: "/internal/categories",
          label: "Kategori Sektor Bisnis",
          icon: Tag,
        },
      ],
    },
    {
      groupLabel: "PENGATURAN & TIM",
      items: [
        {
          href: "/internal/role-management",
          label: "Manajemen Role & Matriks Izin",
          icon: ShieldCheck,
        },
        {
          href: "/internal/team",
          label: "Manajemen Tim Internal",
          icon: Users,
        },
        {
          href: "/internal/settings",
          label: "Pengaturan Pembayaran & Vault",
          icon: Settings,
        },
      ],
    },
  ];

  return (
    <AuthGuard>
      <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        {/* SuperAdmin Sidebar with Collapse Feature */}
        <aside
          className={`${
            isCollapsed ? "w-20" : "w-64"
          } bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen sticky top-0 transition-all duration-300 ease-in-out shadow-sm z-30 shrink-0 select-none`}
        >
          {/* 1. Header Brand with Collapse Toggle */}
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 h-16">
            {!isCollapsed ? (
              <>
                <Link
                  href="/internal/dashboard"
                  className="flex items-center space-x-2 overflow-hidden"
                >
                  <Image
                    src="/logo/logo-digisuite.png"
                    alt="DigitaSuite Logo"
                    width={110}
                    height={32}
                    className="h-6 w-auto object-contain dark:brightness-0 dark:invert shrink-0"
                    priority
                  />
                  <span className="font-extrabold text-[9px] bg-rose-500 text-white px-1.5 py-0.5 rounded tracking-wider uppercase shrink-0">
                    INTERNAL
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={toggleCollapse}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Ciutkan Sidebar (Collapse)"
                  aria-label="Ciutkan Sidebar"
                >
                  <PanelLeftClose className="w-4 h-4 text-slate-500" />
                </button>
              </>
            ) : (
              <div className="w-full flex items-center justify-center">
                <button
                  type="button"
                  onClick={toggleCollapse}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-500 hover:bg-rose-500/10 transition-all shadow-sm"
                  title="Bentangkan Sidebar (Expand)"
                  aria-label="Bentangkan Sidebar"
                >
                  <PanelLeft className="w-5 h-5 text-rose-500" />
                </button>
              </div>
            )}
          </div>

          {/* 2. Navigation Section (Scrollable Area) */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
            {navGroups.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-1">
                {group.groupLabel && !isCollapsed && (
                  <p className="px-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 font-mono">
                    {group.groupLabel}
                  </p>
                )}

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center ${
                        isCollapsed ? "justify-center px-2" : "space-x-3 px-3"
                      } py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md font-bold"
                          : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                      }`}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-white" : "text-rose-500"
                        }`}
                      />
                      {!isCollapsed && <span>{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* 3. Bottom Footer Section */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 space-y-2 shrink-0">
            {/* SuperAdmin User Profile */}
            <Link
              href="/internal/profile"
              className={`flex items-center ${
                isCollapsed ? "justify-center p-1.5" : "space-x-2.5 px-2.5 py-1.5"
              } rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all`}
              title={
                isCollapsed
                  ? `${internalUser?.name || "SuperAdmin"} (Internal Console)`
                  : undefined
              }
            >
              <div className="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                <User className="w-4 h-4" />
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-xs truncate text-slate-900 dark:text-white">
                    {internalUser?.name || "SuperAdmin CEO"}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {internalUser?.email}
                  </p>
                </div>
              )}
            </Link>

            {/* Action Button Logout Internal */}
            <button
              onClick={handleInternalLogout}
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center p-2" : "justify-center space-x-2 px-2.5 py-1.5"
              } rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all cursor-pointer`}
              title={isCollapsed ? "Keluar Console (Logout)" : undefined}
            >
              <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
              {!isCollapsed && <span>Keluar Console (Logout)</span>}
            </button>

            {!isCollapsed && (
              <div className="flex items-center justify-between px-1 pt-1 text-[10px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                    PT DigitaLink
                  </span>
                </div>
                <span className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 px-1.5 py-0.5 rounded font-bold font-mono">
                  SUPERADMIN
                </span>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 backdrop-blur px-6 py-4 flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <h1 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Internal SuperAdmin Console — PT DigitaLink Global Integration
                Innovation
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <ThemeToggle />
              <div className="text-xs text-right border-l border-slate-200 dark:border-slate-800 pl-4">
                <p className="font-bold text-slate-900 dark:text-white">
                  {internalUser?.name || "SuperAdmin CEO"}
                </p>
                <p className="text-[10px] text-rose-500 font-mono font-bold">
                  SUPERADMIN ROLE
                </p>
              </div>
            </div>
          </header>

          <main className="p-8 flex-1">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
