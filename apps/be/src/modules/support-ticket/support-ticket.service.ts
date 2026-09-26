import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SupportTicketCategory } from '../../core/database/entities/tenant/support-ticket-category.entity';
import { SupportTicket, SupportTicketReply } from '../../core/database/entities/tenant/support-ticket.entity';

@Injectable()
export class SupportTicketService {
  private readonly logger = new Logger('SupportTicketService');

  constructor(
    @InjectRepository(SupportTicketCategory)
    private readonly categoryRepository: Repository<SupportTicketCategory>,
    @InjectRepository(SupportTicket)
    private readonly ticketRepository: Repository<SupportTicket>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ==========================================
  // 1. MASTER KATEGORI TIKET & SLA (SUPERADMIN)
  // ==========================================

  async getActiveCategories() {
    return this.categoryRepository.find({
      where: { isActive: true },
      order: { slaHours: 'ASC' },
    });
  }

  async getAllCategories() {
    return this.categoryRepository.find({
      order: { createdAt: 'ASC' },
    });
  }

  async createCategory(dto: { code: string; name: string; description?: string; priority?: string; slaHours?: number; isActive?: boolean }) {
    if (!dto.name || !dto.name.trim()) {
      throw new BadRequestException('Nama kategori tiket wajib diisi.');
    }

    const code = dto.code ? dto.code.trim().toUpperCase() : dto.name.trim().toUpperCase().replace(/\s+/g, '_');
    const existing = await this.categoryRepository.findOne({ where: { code } });
    if (existing) {
      throw new BadRequestException(`Kategori tiket dengan kode '${code}' sudah ada.`);
    }

    const category = this.categoryRepository.create({
      code,
      name: dto.name.trim(),
      description: dto.description || '',
      priority: dto.priority || 'MEDIUM',
      slaHours: dto.slaHours !== undefined ? dto.slaHours : 24,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    const saved = await this.categoryRepository.save(category);
    this.logger.log(`✅ [SupportTicket] Kategori baru '${saved.name}' (${saved.code}) tersimpan.`);
    return saved;
  }

  async updateCategory(id: string, dto: any) {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Kategori tiket tidak ditemukan.');
    }

    if (dto.name && dto.name.trim()) category.name = dto.name.trim();
    if (dto.description !== undefined) category.description = dto.description;
    if (dto.priority) category.priority = dto.priority;
    if (dto.slaHours !== undefined) category.slaHours = dto.slaHours;
    if (dto.isActive !== undefined) category.isActive = dto.isActive;

    const updated = await this.categoryRepository.save(category);
    this.logger.log(`✅ [SupportTicket] Kategori '${updated.name}' diperbarui.`);
    return updated;
  }

  async deleteCategory(id: string) {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Kategori tiket tidak ditemukan.');
    }

    await this.categoryRepository.remove(category);
    this.logger.log(`🗑️ [SupportTicket] Kategori '${category.name}' berhasil dihapus.`);
    return { success: true, message: `Kategori '${category.name}' berhasil dihapus.` };
  }

  // ==========================================
  // 2. SUBMITTED TICKETS & HELPDESK INBOX (DYNAMIC REALTIME)
  // ==========================================

  /**
   * Get single ticket by ID with live SLA breach calculation
   */
  async getTicketById(id: string) {
    const ticket = await this.ticketRepository.findOne({ where: { id } });
    if (!ticket) {
      throw new NotFoundException('Tiket support tidak ditemukan.');
    }

    const now = new Date();
    const isBreached = ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && new Date(ticket.slaDeadline) < now;

    return {
      ...ticket,
      isSlaBreached: isBreached,
    };
  }

  /**
   * Submit a new support ticket (For Tenant FE)
   */
  async createTicket(user: any, dto: { categoryCode: string; subject: string; description: string; priority?: string }) {
    if (!dto.categoryCode || !dto.categoryCode.trim()) {
      throw new BadRequestException('Kategori tiket wajib dipilih.');
    }
    if (!dto.subject || !dto.subject.trim()) {
      throw new BadRequestException('Subjek tiket kendala wajib diisi.');
    }
    if (!dto.description || !dto.description.trim()) {
      throw new BadRequestException('Deskripsi masalah wajib diisi.');
    }

    const category = await this.categoryRepository.findOne({
      where: { code: dto.categoryCode.trim().toUpperCase() },
    });

    const categoryName = category ? category.name : 'Kendala Umum';
    const slaHours = category ? category.slaHours : 24;
    const priority = dto.priority || (category ? category.priority : 'MEDIUM');

    // Calculate SLA Deadline
    const now = new Date();
    const slaDeadline = new Date(now.getTime() + slaHours * 60 * 60 * 1000);

    // Generate unique Ticket Number (e.g. TKT-20260802-1234)
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const ticketNumber = `TKT-${dateStr}-${randomNum}`;

    const initialReply: SupportTicketReply = {
      id: `rep-${Date.now()}`,
      senderId: user?.id || 'TENANT_USER',
      senderName: user?.name || user?.email || 'Tenant User',
      senderRole: 'TENANT',
      message: dto.description.trim(),
      createdAt: now.toISOString(),
    };

    const ticket = this.ticketRepository.create({
      ticketNumber,
      tenantId: user?.tenantId || 'DEFAULT_TENANT',
      tenantName: user?.tenantName || user?.tenantId || 'Perusahaan Tenant',
      createdById: user?.id || 'TENANT_USER',
      createdByName: user?.name || user?.email || 'Tenant Owner',
      createdByEmail: user?.email || 'tenant@digitalink.id',
      categoryId: category?.id,
      categoryCode: dto.categoryCode.trim().toUpperCase(),
      categoryName,
      subject: dto.subject.trim(),
      description: dto.description.trim(),
      priority,
      status: 'OPEN',
      slaHours,
      slaDeadline,
      isSlaBreached: false,
      replies: [initialReply],
    });

    const saved = await this.ticketRepository.save(ticket);
    this.logger.log(`🎉 [SupportTicket] Tiket baru '${saved.ticketNumber}' dari tenant '${saved.tenantName}' berhasil dibuat.`);

    // Emit event for real-time listener
    this.eventEmitter.emit('support-ticket.created', saved);

    return saved;
  }

  /**
   * Get all tickets submitted by a specific tenant (For Tenant FE)
   */
  async getTenantTickets(tenantId: string) {
    const tickets = await this.ticketRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });

    const now = new Date();
    return tickets.map((t) => {
      const isBreached = t.status !== 'RESOLVED' && t.status !== 'CLOSED' && new Date(t.slaDeadline) < now;
      return { ...t, isSlaBreached: isBreached };
    });
  }

  /**
   * Get all submitted tickets from all tenants (For Internal Helpdesk Console)
   */
  async getAllTickets() {
    const tickets = await this.ticketRepository.find({
      order: { createdAt: 'DESC' },
    });

    // Dynamic SLA breach status check
    const now = new Date();
    return tickets.map((t) => {
      const isBreached = t.status !== 'RESOLVED' && t.status !== 'CLOSED' && new Date(t.slaDeadline) < now;
      return {
        ...t,
        isSlaBreached: isBreached,
      };
    });
  }

  /**
   * Add a reply response to a ticket thread (Tenant or SuperAdmin)
   */
  async addReply(ticketId: string, user: any, dto: { message: string }) {
    if (!dto.message || !dto.message.trim()) {
      throw new BadRequestException('Pesan balasan wajib diisi.');
    }

    const ticket = await this.ticketRepository.findOne({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException('Tiket support tidak ditemukan.');
    }

    const isSuperAdmin = user?.role === 'SUPERADMIN' || user?.isSuperAdmin;

    const newReply: SupportTicketReply = {
      id: `rep-${Date.now()}`,
      senderId: user?.id || 'USER_ID',
      senderName: user?.name || (isSuperAdmin ? 'Tim Support SuperAdmin' : 'Owner Tenant'),
      senderRole: isSuperAdmin ? 'SUPERADMIN' : 'TENANT',
      message: dto.message.trim(),
      createdAt: new Date().toISOString(),
    };

    ticket.replies = [...(ticket.replies || []), newReply];

    // Auto-update status to IN_PROGRESS if SuperAdmin replies to an OPEN ticket
    if (isSuperAdmin && ticket.status === 'OPEN') {
      ticket.status = 'IN_PROGRESS';
      ticket.assignedToId = user?.id;
      ticket.assignedToName = user?.name || 'SuperAdmin Support';
    }

    const saved = await this.ticketRepository.save(ticket);
    this.logger.log(`💬 [SupportTicket] Balasan baru ditambahkan pada tiket '${ticket.ticketNumber}'.`);

    // Emit event for real-time listener
    this.eventEmitter.emit('support-ticket.reply_added', { ticketId, reply: newReply, ticket: saved });

    return saved;
  }

  /**
   * Update status or assignment of a ticket (SuperAdmin)
   */
  async updateTicketStatus(ticketId: string, dto: { status?: string; assignedToId?: string; assignedToName?: string }) {
    const ticket = await this.ticketRepository.findOne({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException('Tiket support tidak ditemukan.');
    }

    if (dto.status) ticket.status = dto.status;
    if (dto.assignedToId !== undefined) ticket.assignedToId = dto.assignedToId;
    if (dto.assignedToName !== undefined) ticket.assignedToName = dto.assignedToName;

    const saved = await this.ticketRepository.save(ticket);
    this.logger.log(`✅ [SupportTicket] Status tiket '${ticket.ticketNumber}' diperbarui menjadi '${ticket.status}'.`);

    // Emit event for real-time listener
    this.eventEmitter.emit('support-ticket.status_updated', { ticketId, status: saved.status, ticket: saved });

    return saved;
  }
}
