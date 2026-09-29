'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  LifeBuoy,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  Save,
  Clock,
  Send,
  MessageSquare,
  Sparkles,
  Inbox,
  Filter,
  Radio,
} from 'lucide-react';
import {
  supportTicketApi,
  SupportTicketCategoryItem,
  SupportTicketItem,
} from '@/services/api/support-ticket-api';
import { Modal } from '@/components/ui/modal';

function formatUnderscoreToTitleCase(str: string): string {
  if (!str) return '';
  return str
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export default function SuperAdminSupportTicketsPage() {
  const searchParams = useSearchParams();
  const targetTicketId = searchParams ? searchParams.get('ticketId') : null;
  const [activeTab, setActiveTab] = useState<'INBOX' | 'CATEGORIES'>('INBOX');

  // Master Categories State
  const [categories, setCategories] = useState<SupportTicketCategoryItem[]>([]);
  // Submitted Tickets State
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Category Modal State
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<SupportTicketCategoryItem | null>(null);
  const [formCatCode, setFormCatCode] = useState('');
  const [formCatName, setFormCatName] = useState('');
  const [formCatDescription, setFormCatDescription] = useState('');
  const [formCatPriority, setFormCatPriority] = useState<'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [formCatSlaHours, setFormCatSlaHours] = useState<number>(24);
  const [formCatIsActive, setFormCatIsActive] = useState(true);

  // Ticket Thread Reply Modal State
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketItem | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm State
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Auto-scroll ref for thread chat
  const chatThreadEndRef = useRef<HTMLDivElement | null>(null);

  const fetchAllData = async () => {
    try {
      const [catsData, ticketsData] = await Promise.all([
        supportTicketApi.getAllCategories(),
        supportTicketApi.getAllTickets(),
      ]);
      setCategories(catsData);
      setTickets(ticketsData);
    } catch (err: any) {
      console.error('Failed to fetch support data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Auto-select ticket if ticketId query param is present in URL
  useEffect(() => {
    if (targetTicketId && tickets.length > 0) {
      const found = tickets.find((t) => t.id === targetTicketId);
      if (found) {
        setSelectedTicket(found);
        setActiveTab('INBOX');
      }
    }
  }, [targetTicketId, tickets]);

  // REALTIME LIVE SYNC POLLING (Runs every 2.5s for instant SuperAdmin inbox & thread sync)
  useEffect(() => {
    const liveSyncInterval = setInterval(async () => {
      if (selectedTicket) {
        try {
          const freshTicket = await supportTicketApi.getTicketById(selectedTicket.id);
          if (
            freshTicket.replies?.length !== selectedTicket.replies?.length ||
            freshTicket.status !== selectedTicket.status
          ) {
            setSelectedTicket(freshTicket);
            setTickets((prev) => prev.map((t) => (t.id === freshTicket.id ? freshTicket : t)));
          }
        } catch (e) {
          console.error('Live sync thread error:', e);
        }
      } else if (activeTab === 'INBOX') {
        try {
          const ticketsData = await supportTicketApi.getAllTickets();
          setTickets(ticketsData);
        } catch (e) {}
      }
    }, 2500);

    return () => clearInterval(liveSyncInterval);
  }, [selectedTicket, activeTab]);

  // Auto-scroll to bottom whenever selectedTicket replies update
  useEffect(() => {
    if (selectedTicket && chatThreadEndRef.current) {
      chatThreadEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedTicket?.replies?.length]);

  // Category CRUD Handlers
  const handleOpenAddCatModal = () => {
    setEditingCategory(null);
    setFormCatCode('');
    setFormCatName('');
    setFormCatDescription('');
    setFormCatPriority('MEDIUM');
    setFormCatSlaHours(24);
    setFormCatIsActive(true);
    setIsCatModalOpen(true);
  };

  const handleOpenEditCatModal = (cat: SupportTicketCategoryItem) => {
    setEditingCategory(cat);
    setFormCatCode(cat.code);
    setFormCatName(cat.name);
    setFormCatDescription(cat.description || '');
    setFormCatPriority(cat.priority || 'MEDIUM');
    setFormCatSlaHours(cat.slaHours || 24);
    setFormCatIsActive(cat.isActive);
    setIsCatModalOpen(true);
  };

  const handleSubmitCatForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      if (editingCategory) {
        const updated = await supportTicketApi.updateCategory(editingCategory.id, {
          name: formCatName,
          description: formCatDescription,
          priority: formCatPriority,
          slaHours: formCatSlaHours,
          isActive: formCatIsActive,
        });

        setCategories((prev) => prev.map((c) => (c.id === editingCategory.id ? updated : c)));
        setSuccessMessage(`Kategori Tiket '${updated.name}' berhasil diperbarui!`);
      } else {
        const created = await supportTicketApi.createCategory({
          code: formCatCode,
          name: formCatName,
          description: formCatDescription,
          priority: formCatPriority,
          slaHours: formCatSlaHours,
          isActive: formCatIsActive,
        });

        setCategories((prev) => [...prev, created]);
        setSuccessMessage(`Kategori Tiket baru '${created.name}' berhasil ditambahkan!`);
      }

      setIsCatModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menyimpan kategori tiket support.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await supportTicketApi.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setSuccessMessage('Kategori tiket berhasil dihapus.');
      setDeleteTargetId(null);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menghapus kategori tiket.');
    }
  };

  // Ticket Helpdesk Handlers
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    setIsSendingReply(true);
    try {
      const updated = await supportTicketApi.addReply(selectedTicket.id, replyMessage.trim());
      setSelectedTicket(updated);
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setReplyMessage('');
    } catch (err: any) {
      alert(err.message || 'Gagal mengirim balasan.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedTicket) return;
    try {
      const updated = await supportTicketApi.updateTicketStatus(selectedTicket.id, { status });
      setSelectedTicket(updated);
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSuccessMessage(`Status tiket '${updated.ticketNumber}' diubah ke ${formatUnderscoreToTitleCase(status)}!`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      alert(err.message || 'Gagal mengubah status tiket.');
    }
  };

  // Filters
  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.tenantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.createdByName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPriorityBadge = (priority: string) => {
    const formatted = formatUnderscoreToTitleCase(priority);
    switch (priority) {
      case 'URGENT':
        return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-500 border border-rose-500/40 animate-pulse font-sans">{formatted}</span>;
      case 'HIGH':
        return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-500 border border-amber-500/40 font-sans">{formatted}</span>;
      case 'MEDIUM':
        return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-[#0093E5]/20 text-[#0093E5] border border-[#0093E5]/40 font-sans">{formatted}</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-slate-500/20 text-slate-400 border border-slate-500/40 font-sans">{formatted}</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center gap-1 font-sans"><Clock className="w-3.5 h-3.5" /> Open (Baru Dikirim)</span>;
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#0093E5]/10 text-[#0093E5] border border-[#0093E5]/20 flex items-center gap-1 font-sans"><Sparkles className="w-3.5 h-3.5" /> In Progress (Sedang Ditangani)</span>;
      case 'RESOLVED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1 font-sans"><CheckCircle2 className="w-3.5 h-3.5" /> Resolved (Selesai)</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-500/10 text-slate-400 border border-slate-500/20 font-sans">Closed (Ditutup)</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-rose-500" />
            Support Ticket Helpdesk Console & SLA
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Inbox Helpdesk Tiket Masuk dari Tenant & Kelola Master Kategori SLA Penanganan (Realtime Live Sync).
          </p>
        </div>

        {/* Tab Selector Buttons */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <button
            onClick={() => setActiveTab('INBOX')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'INBOX'
                ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Inbox className="w-4 h-4" /> Inbox Tiket Masuk ({tickets.length})
          </button>
          <button
            onClick={() => setActiveTab('CATEGORIES')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'CATEGORIES'
                ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LifeBuoy className="w-4 h-4" /> Master Kategori & SLA
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* TAB 1: INBOX TIKET MASUK TENANT */}
      {activeTab === 'INBOX' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            {/* Dropdown Select Status Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-rose-500" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Filter Status Tiket:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-rose-500 cursor-pointer shadow-sm"
              >
                <option value="ALL">Semua Status Tiket (Default All)</option>
                <option value="OPEN">Open (Baru Dikirim)</option>
                <option value="IN_PROGRESS">In Progress (Sedang Ditangani)</option>
                <option value="RESOLVED">Resolved (Selesai)</option>
                <option value="CLOSED">Closed (Ditutup)</option>
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari tenant / tiket / subjek..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-rose-500 font-medium text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-400 border-b border-slate-200 dark:border-slate-800 uppercase font-mono font-bold">
                  <tr>
                    <th className="p-4">No. Tiket & Tenant</th>
                    <th className="p-4">Subjek Kendala</th>
                    <th className="p-4">Prioritas</th>
                    <th className="p-4">SLA Deadline</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Aksi Tanggapi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        Tidak ada tiket support ditemukan untuk filter status ini.
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-4">
                          <div className="space-y-0.5">
                            <span className="font-mono text-amber-500 font-bold">{t.ticketNumber}</span>
                            <p className="font-bold text-slate-900 dark:text-white truncate">{t.tenantName}</p>
                            <p className="text-[10px] text-slate-400">{t.createdByName} ({t.createdByEmail})</p>
                          </div>
                        </td>

                        <td className="p-4">
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-900 dark:text-white max-w-xs truncate">{t.subject}</p>
                            <span className="text-[10px] text-slate-400 font-sans font-semibold">
                              {formatUnderscoreToTitleCase(t.categoryName || t.categoryCode)}
                            </span>
                          </div>
                        </td>

                        <td className="p-4">{getPriorityBadge(t.priority)}</td>

                        <td className="p-4">
                          <div className="space-y-0.5 font-mono text-[11px]">
                            <p className="text-slate-700 dark:text-slate-300">
                              {new Date(t.slaDeadline).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                            </p>
                            {t.isSlaBreached ? (
                              <span className="text-[9px] font-bold text-rose-500 bg-rose-500/10 border border-rose-500/30 px-1.5 py-0.5 rounded animate-pulse font-sans">
                                🚨 SLA Terlewati
                              </span>
                            ) : (
                              <span className="text-[9px] text-emerald-500 font-sans">Target {t.slaHours} Jam</span>
                            )}
                          </div>
                        </td>

                        <td className="p-4">{getStatusBadge(t.status)}</td>

                        <td className="p-4 text-right">
                          <button
                            onClick={() => setSelectedTicket(t)}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs transition-all shadow-md inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Tanggapi ({t.replies?.length || 0})
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MASTER KATEGORI TIKET & SLA */}
      {activeTab === 'CATEGORIES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari kategori tiket..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-rose-500 font-medium text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              onClick={handleOpenAddCatModal}
              className="px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Kategori Tiket
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredCategories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-amber-500 font-mono font-bold">{cat.code}</span>
                    {getPriorityBadge(cat.priority)}
                  </div>

                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">{cat.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{cat.description}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-400" /> Target SLA Penanganan:
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white font-mono">{cat.slaHours} Jam</span>
                  </div>

                  <div className="flex items-center justify-between">
                    {cat.isActive ? (
                      <span className="text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-bold">
                        AKTIF
                      </span>
                    ) : (
                      <span className="text-rose-500 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded text-[10px] font-bold">
                        NONAKTIF
                      </span>
                    )}

                    <div className="flex gap-1">
                      <button
                        onClick={() => handleOpenEditCatModal(cat)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-amber-500" />
                      </button>
                      <button
                        onClick={() => setDeleteTargetId(cat.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-colors border border-rose-500/30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ticket Response & Conversation Thread Modal (Using Base Modal Component) */}
      <Modal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        badge={
          selectedTicket && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-amber-500">{selectedTicket.ticketNumber}</span>
              {getStatusBadge(selectedTicket.status)}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 border border-rose-500/30 flex items-center gap-1">
                <Radio className="w-3 h-3 animate-ping text-rose-500" /> LIVE STREAM ACTIVE
              </span>
            </div>
          )
        }
        title={selectedTicket?.subject}
        subtitle={
          selectedTicket
            ? `Tenant: ${selectedTicket.tenantName} (${selectedTicket.createdByName})`
            : undefined
        }
        size="2xl"
        footer={
          selectedTicket && (
            <form onSubmit={handleSendReply} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Tulis balasan solusi tim SuperAdmin untuk tenant..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                disabled={isSendingReply}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" /> {isSendingReply ? 'Balas...' : 'Kirim Balasan'}
              </button>
            </form>
          )
        }
      >
        {selectedTicket && (
          <div className="space-y-4">
            {/* Status Action Buttons */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Ubah Status Tiket:</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleUpdateStatus('IN_PROGRESS')}
                  className="px-3 py-1 rounded-xl bg-[#0093E5]/10 dark:bg-[#0093E5]/20 text-[#0093E5] border border-[#0093E5]/30 text-xs font-bold cursor-pointer hover:bg-[#0093E5]/20"
                >
                  In Progress (Sedang Ditangani)
                </button>
                <button
                  onClick={() => handleUpdateStatus('RESOLVED')}
                  className="px-3 py-1 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold cursor-pointer hover:bg-emerald-500/20"
                >
                  Resolved (Selesai)
                </button>
                <button
                  onClick={() => handleUpdateStatus('CLOSED')}
                  className="px-3 py-1 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-700"
                >
                  Closed (Ditutup)
                </button>
              </div>
            </div>

            {/* Chat Thread Messages */}
            <div className="space-y-3 pt-2">
              {selectedTicket.replies?.map((rep) => {
                const isSuperAdmin = rep.senderRole === 'SUPERADMIN';
                const displayName = isSuperAdmin
                  ? 'Tim Support DigitaLink'
                  : `${rep.senderName} (${selectedTicket.tenantName})`;

                return (
                  <div
                    key={rep.id}
                    className={`p-4 rounded-2xl border text-xs space-y-1.5 max-w-[85%] ${
                      isSuperAdmin
                        ? 'ml-auto bg-rose-500/10 border-rose-500/30 text-slate-900 dark:text-white'
                        : 'mr-auto bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200/40 dark:border-slate-800/60 pb-1">
                      <span className="font-bold font-mono text-[11px]">{displayName}</span>
                      <span className="text-[10px] opacity-70">
                        {new Date(rep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap">{rep.message}</p>
                  </div>
                );
              })}
              <div ref={chatThreadEndRef} />
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Category Modal (Using Base Modal Component) */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => setIsCatModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-rose-500" />
            {editingCategory ? 'Edit Kategori Tiket' : 'Tambah Kategori Tiket Support'}
          </span>
        }
        size="md"
      >
        <form onSubmit={handleSubmitCatForm} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kode Kategori (Unique)</label>
            <input
              type="text"
              required
              disabled={!!editingCategory}
              placeholder="LOGIN_ISSUE"
              value={formCatCode}
              onChange={(e) => setFormCatCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-amber-600 dark:text-amber-300 font-mono focus:outline-none focus:border-rose-500 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nama Kategori Tiket</label>
            <input
              type="text"
              required
              placeholder="Kendala Akses & Sesi Login"
              value={formCatName}
              onChange={(e) => setFormCatName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Prioritas Tiket</label>
              <select
                value={formCatPriority}
                onChange={(e) => setFormCatPriority(e.target.value as any)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-amber-600 dark:text-amber-400 font-bold focus:outline-none focus:border-rose-500"
              >
                <option value="URGENT">Urgent (Sangat Mendesak)</option>
                <option value="HIGH">High (Tinggi)</option>
                <option value="MEDIUM">Medium (Sedang)</option>
                <option value="LOW">Low (Rendah)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Target SLA (Jam)</label>
              <input
                type="number"
                required
                min={1}
                value={formCatSlaHours}
                onChange={(e) => setFormCatSlaHours(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-rose-500 dark:text-rose-400 font-mono focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Deskripsi Ringkas</label>
            <textarea
              rows={2}
              value={formCatDescription}
              onChange={(e) => setFormCatDescription(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formCatIsActive}
                onChange={(e) => setFormCatIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-rose-500 focus:ring-0"
              />
              <span>Status Aktif di Form Support Tenant</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsCatModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {isSubmitting ? 'Menyimpan...' : 'Simpan Kategori'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal (Using Base Modal Component) */}
      <Modal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        size="sm"
        showCloseButton={false}
      >
        <div className="space-y-4 text-center py-2">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Hapus Kategori Tiket</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Apakah Anda yakin ingin menghapus kategori tiket support ini?
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setDeleteTargetId(null)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={() => deleteTargetId && handleDeleteCategory(deleteTargetId)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md cursor-pointer"
            >
              Ya, Hapus Kategori
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
