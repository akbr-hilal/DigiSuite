'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/auth-store';
import {
  LifeBuoy,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  MessageSquare,
  ChevronRight,
  Sparkles,
  Radio,
} from 'lucide-react';
import {
  supportTicketApi,
  SupportTicketCategoryItem,
  SupportTicketItem,
} from '@/services/api/support-ticket-api';
import { Modal } from '@/components/ui/modal';
import { toast } from 'react-toastify';

export default function TenantSupportPage() {
  const { user } = useAuthStore();
  const [categories, setCategories] = useState<SupportTicketCategoryItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // New Ticket Modal State
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false);
  const [formCategoryCode, setFormCategoryCode] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPriority, setFormPriority] = useState<'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Thread Reply Modal State
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketItem | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  // Auto-scroll ref for thread chat
  const chatThreadEndRef = useRef<HTMLDivElement | null>(null);

  const fetchTenantData = async () => {
    try {
      const [catsData, ticketsData] = await Promise.all([
        supportTicketApi.getActiveCategories(),
        supportTicketApi.getTenantTickets(),
      ]);
      setCategories(catsData);
      setTickets(ticketsData);
      if (catsData.length > 0 && !formCategoryCode) {
        setFormCategoryCode(catsData[0].code);
      }
    } catch (err: any) {
      console.error('Failed to fetch support data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchTenantData();
  }, []);

  // REALTIME LIVE SYNC POLLING (Runs every 2.5s for instant thread & inbox sync)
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
      } else {
        try {
          const ticketsData = await supportTicketApi.getTenantTickets();
          setTickets(ticketsData);
        } catch (e) {}
      }
    }, 2500);

    return () => clearInterval(liveSyncInterval);
  }, [selectedTicket]);

  // Auto-scroll to bottom whenever selectedTicket replies update
  useEffect(() => {
    if (selectedTicket && chatThreadEndRef.current) {
      chatThreadEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedTicket?.replies?.length]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const created = await supportTicketApi.createTicket({
        categoryCode: formCategoryCode,
        subject: formSubject,
        description: formDescription,
        priority: formPriority,
      });

      setTickets((prev) => [created, ...prev]);
      toast.success(`Tiket '${created.ticketNumber}' berhasil dikirim ke tim Support!`);
      setIsNewTicketModalOpen(false);
      setFormSubject('');
      setFormDescription('');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengirim tiket kendala.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    setIsSendingReply(true);
    try {
      const updated = await supportTicketApi.addReply(selectedTicket.id, replyMessage.trim());
      setSelectedTicket(updated);
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setReplyMessage('');
      toast.success('Balasan berhasil dikirim!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengirim balasan.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const filteredTickets = tickets.filter(
    (t) =>
      t.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.categoryName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center gap-1 font-mono"><Clock className="w-3.5 h-3.5" /> OPEN (Baru Dikirim)</span>;
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#0093E5]/10 text-[#0093E5] border border-[#0093E5]/20 flex items-center gap-1 font-mono"><Sparkles className="w-3.5 h-3.5" /> DIPROSES DENGAN SLA</span>;
      case 'RESOLVED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1 font-mono"><CheckCircle2 className="w-3.5 h-3.5" /> SELESAI</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-500/10 text-slate-400 border border-slate-500/20 font-mono">DITUTUP</span>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold mb-2">
            <LifeBuoy className="w-3.5 h-3.5" />
            Pusat Bantuan & Layanan Toko 24/7
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Pusat Bantuan & Tiket Kendala Toko
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Ada pertanyaan atau kendala operasional? Ajukan tiket bantuan di sini atau hubungi langsung CS WhatsApp kami.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="https://wa.me/6281234567890?text=Halo%20DigitaSuite%2C%20saya%20butuh%20bantuan%20untuk%20toko%20saya"
            target="_blank"
            rel="noopener noreferrer"
          >
            <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer">
              <span>Chat CS WhatsApp (24/7)</span>
            </button>
          </a>

          <button
            onClick={() => setIsNewTicketModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:opacity-90 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Tiket Bantuan Baru</span>
          </button>
        </div>
      </div>

      {/* Quick FAQ Cards for Beginners */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-[#0093E5]/10 text-[#0093E5] flex items-center justify-center font-black text-[10px]">1</span>
            Hubungkan Printer Struk
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Aktifkan bluetooth di tablet/HP Anda, lakukan pairing dengan printer thermal, lalu klik cetak nota saat pembayaran selesai.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center font-black text-[10px]">2</span>
            Buka Shift & Transaksi Kasir
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Sebelum melayani pembeli pertama, masukkan modal awal uang laci di kasir POS agar perhitungan kas shift akurat.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-black text-[10px]">3</span>
            Tambah Akun Karyawan
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Buka menu 'Karyawan & Kasir', klik '+ Tambah Anggota Tim', pilih peran KASIR dan tentukan password akun mereka.
          </p>
        </div>
      </div>

      {/* Tickets List Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-500" /> Histori Tiket Support Anda ({tickets.length})
          </h2>

          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari tiket / nomor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-[#0093E5] text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {filteredTickets.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
            <LifeBuoy className="w-10 h-10 text-slate-400 mx-auto opacity-50" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Belum Ada Tiket Support Ditanyakan</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Jika mengalami kendala transaksi, pembayaran, atau modul, silakan buat tiket baru di atas.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => setSelectedTicket(ticket)}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#0093E5] transition-all shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-amber-500">{ticket.ticketNumber}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {ticket.categoryName}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">{ticket.subject}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{ticket.description}</p>
                </div>

                <div className="flex items-center gap-4 sm:flex-shrink-0 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 dark:border-slate-800">
                  {getStatusBadge(ticket.status)}
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Ticket Modal (Using Base Modal Component) */}
      <Modal
        isOpen={isNewTicketModalOpen}
        onClose={() => setIsNewTicketModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-amber-500" /> Form Tiket Bantuan Technical Support
          </span>
        }
        size="lg"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kategori Kendala</label>
            <select
              value={formCategoryCode}
              onChange={(e) => {
                setFormCategoryCode(e.target.value);
                const selectedCat = categories.find((c) => c.code === e.target.value);
                if (selectedCat) setFormPriority(selectedCat.priority);
              }}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5]"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.code}>
                  {cat.name} (SLA: {cat.slaHours} Jam)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Subjek Masalah</label>
            <input
              type="text"
              required
              placeholder="misal: Kendala cetak struk kasir thermal"
              value={formSubject}
              onChange={(e) => setFormSubject(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Detail Kendala & Kronologi</label>
            <textarea
              rows={4}
              required
              placeholder="Tuliskan secara jelas kronologi masalah yang dialami di modul DigitaSuite..."
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5] leading-relaxed"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsNewTicketModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:from-[#003d61] hover:to-[#0082cb] text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" /> {isSubmitting ? 'Mengirim Tiket...' : 'Kirim Tiket Support'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Ticket Thread Discussion Modal (Using Base Modal Component) */}
      <Modal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        badge={
          selectedTicket && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-amber-500">{selectedTicket.ticketNumber}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                <Radio className="w-3 h-3 animate-ping text-emerald-500" /> LIVE CHAT SYNC
              </span>
            </div>
          )
        }
        title={selectedTicket?.subject}
        subtitle={selectedTicket?.categoryName}
        size="2xl"
        footer={
          selectedTicket && selectedTicket.status !== 'CLOSED' ? (
            <form onSubmit={handleSendReply} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Tulis balasan pesan untuk tim support..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5]"
              />
              <button
                type="submit"
                disabled={isSendingReply}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:from-[#003d61] hover:to-[#0082cb] text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" /> {isSendingReply ? 'Mengirim...' : 'Kirim'}
              </button>
            </form>
          ) : (
            <div className="p-3 text-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs font-bold font-mono">
              Tiket ini sudah ditutup. Silakan buat tiket baru jika membutuhkan bantuan lagi.
            </div>
          )
        }
      >
        {selectedTicket && (
          <div className="space-y-3 pt-2">
            {selectedTicket.replies?.map((rep) => {
              const isTenantSender = rep.senderRole === 'TENANT';
              const displayName = isTenantSender ? `${rep.senderName} (Anda)` : 'Tim Support DigitaLink';

              return (
                <div
                  key={rep.id}
                  className={`p-4 rounded-2xl border text-xs space-y-1.5 max-w-[85%] ${
                    isTenantSender
                      ? 'ml-auto bg-[#0093E5]/10 border-[#0093E5]/30 text-slate-900 dark:text-slate-100'
                      : 'mr-auto bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/40 dark:border-slate-700/40 pb-1">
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
        )}
      </Modal>
    </div>
  );
}
