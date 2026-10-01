'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import {
  MessageSquare,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  Eye,
  Mail,
  Send,
  Sparkles,
  Smartphone,
  Check,
} from 'lucide-react';
import { notificationTemplateApi, NotificationTemplateItem } from '@/services/api/notification-template-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/form-controls';

export default function SuperAdminNotificationTemplatesPage() {
  const [templates, setTemplates] = useState<NotificationTemplateItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplateItem | null>(null);

  // Form State
  const [formCode, setFormCode] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formChannel, setFormChannel] = useState<'WHATSAPP' | 'EMAIL' | 'ALL'>('WHATSAPP');
  const [formSubject, setFormSubject] = useState('');
  const [formBodyTemplate, setFormBodyTemplate] = useState('');
  const [formVariablesText, setFormVariablesText] = useState('staffName, toEmail, tempPassword, role, portalUrl');
  const [formIsActive, setFormIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Preview Modal State
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewChannel, setPreviewChannel] = useState<'WHATSAPP' | 'EMAIL'>('EMAIL');
  const [previewSubject, setPreviewSubject] = useState('');
  const [previewBody, setPreviewBody] = useState('');

  // Delete Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<NotificationTemplateItem | null>(null);

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const data = await notificationTemplateApi.getAllTemplates();
      setTemplates(data);
    } catch (err: any) {
      console.error('Failed to fetch notification templates:', err);
      toast.error(err.message || 'Gagal memuat master templat notifikasi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleOpenAddModal = () => {
    setEditingTemplate(null);
    setFormCode('');
    setFormTitle('');
    setFormChannel('EMAIL');
    setFormSubject('[DigitaSuite] Selamat Datang! Login Portal Staf');
    setFormBodyTemplate('');
    setFormVariablesText('staffName, toEmail, tempPassword, role, portalUrl');
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tpl: NotificationTemplateItem) => {
    setEditingTemplate(tpl);
    setFormCode(tpl.code);
    setFormTitle(tpl.title);
    setFormChannel((tpl.channel as any) || 'EMAIL');
    setFormSubject(tpl.subject || '');
    setFormBodyTemplate(tpl.bodyTemplate);
    setFormVariablesText((tpl.variables || []).join(', '));
    setFormIsActive(tpl.isActive);
    setIsModalOpen(true);
  };

  const handleOpenPreview = (channel?: 'WHATSAPP' | 'EMAIL' | 'ALL', subjectStr?: string, bodyStr?: string) => {
    const targetChannel = (channel === 'WHATSAPP' ? 'WHATSAPP' : 'EMAIL') as 'WHATSAPP' | 'EMAIL';
    const subj = subjectStr !== undefined ? subjectStr : formSubject;
    const rawBody = bodyStr !== undefined ? bodyStr : formBodyTemplate;

    const sampleBody = rawBody
      .replace(/{{staffName}}/g, 'Ahmad Kasir')
      .replace(/{{toEmail}}/g, 'ahmad@kopikenangan.id')
      .replace(/{{ownerEmail}}/g, 'budi.santoso@kopikenangan.id')
      .replace(/{{tempPassword}}/g, 'DigiPass_xK9m2P')
      .replace(/{{role}}/g, 'KASIR')
      .replace(/{{portalUrl}}/g, 'http://localhost:3000/login')
      .replace(/{{loginUrl}}/g, 'http://localhost:3000/login')
      .replace(/{{ownerName}}/g, 'Budi Santoso')
      .replace(/{{tenantName}}/g, 'Kopi Kenangan Nusantara')
      .replace(/{{trialDurationDays}}/g, '14')
      .replace(/{{invoiceNumber}}/g, 'INV/2026/DIGI-8821')
      .replace(/{{amount}}/g, '299.000')
      .replace(/{{verificationCode}}/g, '849201')
      .replace(/{{verificationUrl}}/g, 'http://localhost:3000/verify-email?token=sample-uuid-token')
      .replace(/{{expiredInMinutes}}/g, '1440');

    setPreviewChannel(targetChannel);
    setPreviewSubject(subj || 'Pemberitahuan Sistem DigitaSuite');
    setPreviewBody(sampleBody);
    setIsPreviewModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const variables = formVariablesText
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v.length > 0);

    try {
      if (editingTemplate) {
        const updated = await notificationTemplateApi.updateTemplate(editingTemplate.id, {
          title: formTitle,
          channel: formChannel,
          subject: formSubject,
          bodyTemplate: formBodyTemplate,
          variables,
          isActive: formIsActive,
        });

        setTemplates((prev) => prev.map((t) => (t.id === editingTemplate.id ? updated : t)));
        toast.success(`Templat Notifikasi '${updated.title}' berhasil diperbarui!`);
      } else {
        const created = await notificationTemplateApi.createTemplate({
          code: formCode,
          title: formTitle,
          channel: formChannel,
          subject: formSubject,
          bodyTemplate: formBodyTemplate,
          variables,
          isActive: formIsActive,
        });

        setTemplates((prev) => [...prev, created]);
        toast.success(`Templat Notifikasi baru '${created.title}' berhasil ditambahkan!`);
      }

      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan templat notifikasi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deleteTarget) return;
    try {
      await notificationTemplateApi.deleteTemplate(deleteTarget.id);
      setTemplates((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      toast.success(`Templat '${deleteTarget.title}' berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus templat notifikasi.');
    }
  };

  const filteredTemplates = templates.filter(
    (t) =>
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.bodyTemplate.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner Component */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-rose-500" />
            Master Templat Notifikasi WhatsApp & Email
          </span>
        }
        description="Kelola teks otomatis pesan sistem, password staf baru, reminder subskripsi, kwitansi pembayaran, & broadcast WhatsApp."
        action={
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari templat / kode..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-rose-500 font-medium text-slate-900 dark:text-slate-100"
              />
            </div>

            <Button
              variant="gradient-tenant"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleOpenAddModal}
            >
              Tambah Templat Notifikasi
            </Button>
          </div>
        }
      />

      {/* Templates Grid Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-400 italic">
            Memuat templat notifikasi dari database...
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 italic">
            Tidak ada templat notifikasi ditemukan.
          </div>
        ) : (
          filteredTemplates.map((tpl) => (
            <Card key={tpl.id} className="flex flex-col justify-between p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-amber-500 font-mono font-bold">{tpl.code}</span>

                  {tpl.channel === 'WHATSAPP' ? (
                    <Badge variant="success" size="sm" icon={<Send className="w-3 h-3" />}>
                      WHATSAPP
                    </Badge>
                  ) : tpl.channel === 'EMAIL' ? (
                    <Badge variant="info" size="sm" icon={<Mail className="w-3 h-3" />}>
                      EMAIL
                    </Badge>
                  ) : (
                    <Badge variant="warning" size="sm" icon={<Sparkles className="w-3 h-3" />}>
                      OMNICHANNEL
                    </Badge>
                  )}
                </div>

                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">{tpl.title}</h3>
                  {tpl.subject && (
                    <p className="text-[11px] font-mono text-amber-500 font-medium truncate mt-0.5">
                      Subjek: {tpl.subject}
                    </p>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap line-clamp-4 max-h-32 overflow-hidden">
                  {tpl.bodyTemplate}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" /> Variabel Dinamis:
                  </span>
                  <div className="flex gap-1 flex-wrap">
                    {tpl.variables?.map((v) => (
                      <span
                        key={v}
                        className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[10px] font-mono"
                      >
                        {`{{${v}}}`}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  {tpl.isActive ? (
                    <Badge variant="success" size="sm">
                      AKTIF
                    </Badge>
                  ) : (
                    <Badge variant="danger" size="sm">
                      NONAKTIF
                    </Badge>
                  )}

                  {/* Icon Only Action Buttons with Hover Tooltip */}
                  <div className="flex gap-1.5">
                    <IconButton
                      variant="outline"
                      size="xs"
                      tooltip="Pratinjau Tampilan Template (Live Preview)"
                      icon={<Eye className="w-3.5 h-3.5 text-[#0093E5]" />}
                      onClick={() => handleOpenPreview(tpl.channel as any, tpl.subject, tpl.bodyTemplate)}
                    />
                    <IconButton
                      variant="outline"
                      size="xs"
                      tooltip="Edit Templat Notifikasi"
                      icon={<Edit2 className="w-3.5 h-3.5 text-amber-500" />}
                      onClick={() => handleOpenEditModal(tpl)}
                    />
                    <IconButton
                      variant="danger"
                      size="xs"
                      tooltip="Hapus Templat Notifikasi"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => setDeleteTarget(tpl)}
                    />
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTemplate ? 'Edit Templat Notifikasi' : 'Tambah Templat Notifikasi Baru'}
        size="lg"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Kode Templat (Unique Code)"
              required
              disabled={!!editingTemplate}
              placeholder="STAFF_WELCOME_EMAIL"
              value={formCode}
              onChange={(e) => setFormCode(e.target.value.toUpperCase())}
            />

            <Select
              label="Kanal Pengiriman"
              value={formChannel}
              onChange={(e: any) => setFormChannel(e.target.value)}
            >
              <option value="EMAIL">EMAIL (SMTP Service)</option>
              <option value="WHATSAPP">WHATSAPP (Direct Message & Broadcast)</option>
              <option value="ALL">OMNICHANNEL (Email & WhatsApp)</option>
            </Select>
          </div>

          <Input
            label="Judul Templat"
            required
            placeholder="Pesan Selamat Datang & Password Sementara Staf Baru"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
          />

          <Input
            label="Subjek Pesan (Email Only)"
            placeholder="Selamat Datang! Login Portal Staf DigitaSuite"
            value={formSubject}
            onChange={(e) => setFormSubject(e.target.value)}
          />

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Isi Teks Notifikasi (HTML untuk Email / Plain Text untuk WA)
              </label>
              <button
                type="button"
                onClick={() => handleOpenPreview(formChannel, formSubject, formBodyTemplate)}
                className="text-xs font-bold text-[#0093E5] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Pratinjau Tampilan (Live Preview)
              </button>
            </div>
            <textarea
              rows={8}
              required
              placeholder="<!DOCTYPE html>... Halo {{staffName}}, password sementara Anda {{tempPassword}}..."
              value={formBodyTemplate}
              onChange={(e) => setFormBodyTemplate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-rose-500 leading-relaxed"
            />
          </div>

          <Input
            label="Daftar Variabel Dinamis (Pisahkan Koma)"
            placeholder="staffName, toEmail, tempPassword, role, portalUrl"
            value={formVariablesText}
            onChange={(e) => setFormVariablesText(e.target.value)}
          />

          <div className="flex items-center gap-2 pt-1">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-rose-500 focus:ring-0"
              />
              <span>Status Templat Aktif di Dispatcher System</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Eye className="w-4 h-4 text-[#0093E5]" />}
              onClick={() => handleOpenPreview(formChannel, formSubject, formBodyTemplate)}
            >
              Preview Sesuai Kanal ({formChannel})
            </Button>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="gradient-tenant" isLoading={isSubmitting}>
                Simpan Templat
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Live Preview Modal */}
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-[#0093E5]" />
            Pratinjau Tampilan Notifikasi ({previewChannel})
          </span>
        }
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
            <button
              onClick={() => setPreviewChannel('EMAIL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                previewChannel === 'EMAIL'
                  ? 'bg-[#0093E5] text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              <Mail className="w-3.5 h-3.5" /> Format Email Client (HTML)
            </button>
            <button
              onClick={() => setPreviewChannel('WHATSAPP')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                previewChannel === 'WHATSAPP'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              <Send className="w-3.5 h-3.5" /> Format WhatsApp Chat Bubble
            </button>
          </div>

          {/* EMAIL CHANNEL MOCKUP PREVIEW */}
          {previewChannel === 'EMAIL' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl text-slate-100 font-sans">
              <div className="bg-slate-950 p-4 border-b border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-400">Dari:</span>
                  <span className="font-mono text-emerald-400 font-bold">"DigitaLink Suite" &lt;no-reply@digitalink.id&gt;</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-400">Kepada:</span>
                  <span className="font-mono text-slate-200">staf@kopikenangan.id</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-900">
                  <span className="font-bold text-slate-400">Subjek Email:</span>
                  <span className="font-extrabold text-amber-400 font-mono">{previewSubject}</span>
                </div>
              </div>

              <div className="p-4 bg-slate-950/50 min-h-[300px]">
                {previewBody.includes('<') && previewBody.includes('>') ? (
                  <iframe
                    srcDoc={previewBody}
                    title="Email Preview"
                    className="w-full h-96 rounded-xl border border-slate-800 bg-white"
                  />
                ) : (
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono whitespace-pre-wrap text-slate-200 leading-relaxed">
                    {previewBody}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* WHATSAPP CHANNEL MOCKUP PREVIEW */}
          {previewChannel === 'WHATSAPP' && (
            <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className="bg-[#075E54] p-3 flex items-center gap-3 text-white">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm">
                  DS
                </div>
                <div>
                  <h4 className="font-bold text-xs flex items-center gap-1">
                    DigitaSuite Bot Official <Check className="w-3 h-3 text-emerald-300" />
                  </h4>
                  <p className="text-[10px] text-emerald-100">Akun Bisnis Terverifikasi</p>
                </div>
              </div>

              <div className="p-4 bg-[#0B141A] min-h-[280px] space-y-3 font-sans">
                <div className="text-center">
                  <span className="bg-[#182229] text-[#8696A0] text-[10px] px-2.5 py-1 rounded-lg">
                    HARI INI
                  </span>
                </div>

                <div className="bg-[#005C4B] text-white p-3 rounded-2xl rounded-tl-none max-w-[85%] text-xs font-medium leading-relaxed shadow-sm space-y-1">
                  <p className="whitespace-pre-wrap">{previewBody.replace(/<[^>]*>/g, '')}</p>
                  <div className="text-[9px] text-emerald-200 text-right font-mono">10:58 AM ✓✓</div>
                </div>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button variant="gradient-tenant" size="sm" onClick={() => setIsPreviewModalOpen(false)}>
              Tutup Pratinjau
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Target Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Templat Notifikasi"
        size="sm"
      >
        <div className="space-y-4 text-center">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Apakah Anda yakin ingin menghapus templat notifikasi <strong>'{deleteTarget?.title}'</strong> dari database?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" size="sm" onClick={handleDeleteTemplate}>
              Ya, Hapus Templat
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
