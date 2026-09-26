import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationTemplate } from '../../core/database/entities/tenant/notification-template.entity';

@Injectable()
export class NotificationTemplateService {
  private readonly logger = new Logger('NotificationTemplateService');

  constructor(
    @InjectRepository(NotificationTemplate)
    private readonly tplRepository: Repository<NotificationTemplate>,
  ) {}

  async getActiveTemplates() {
    return this.tplRepository.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getAllTemplates() {
    return this.tplRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async createTemplate(dto: { code: string; title: string; channel?: string; subject?: string; bodyTemplate: string; variables?: string[]; isActive?: boolean }) {
    if (!dto.code || !dto.code.trim()) {
      throw new BadRequestException('Kode templat notifikasi wajib diisi.');
    }
    if (!dto.title || !dto.title.trim()) {
      throw new BadRequestException('Judul templat notifikasi wajib diisi.');
    }
    if (!dto.bodyTemplate || !dto.bodyTemplate.trim()) {
      throw new BadRequestException('Isi templat notifikasi wajib diisi.');
    }

    const code = dto.code.trim().toUpperCase();
    const existing = await this.tplRepository.findOne({ where: { code } });
    if (existing) {
      throw new BadRequestException(`Templat notifikasi dengan kode '${code}' sudah ada.`);
    }

    const template = this.tplRepository.create({
      code,
      title: dto.title.trim(),
      channel: dto.channel || 'WHATSAPP',
      subject: dto.subject || '',
      bodyTemplate: dto.bodyTemplate.trim(),
      variables: dto.variables || [],
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    const saved = await this.tplRepository.save(template);
    this.logger.log(`✅ [NotificationTemplate] Templat baru '${saved.title}' (${saved.code}) tersimpan.`);
    return saved;
  }

  async updateTemplate(id: string, dto: any) {
    const template = await this.tplRepository.findOne({ where: { id } });
    if (!template) {
      throw new NotFoundException('Templat notifikasi tidak ditemukan.');
    }

    if (dto.title && dto.title.trim()) template.title = dto.title.trim();
    if (dto.channel) template.channel = dto.channel;
    if (dto.subject !== undefined) template.subject = dto.subject;
    if (dto.bodyTemplate && dto.bodyTemplate.trim()) template.bodyTemplate = dto.bodyTemplate.trim();
    if (dto.variables) template.variables = dto.variables;
    if (dto.isActive !== undefined) template.isActive = dto.isActive;

    const updated = await this.tplRepository.save(template);
    this.logger.log(`✅ [NotificationTemplate] Templat '${updated.title}' diperbarui.`);
    return updated;
  }

  async deleteTemplate(id: string) {
    const template = await this.tplRepository.findOne({ where: { id } });
    if (!template) {
      throw new NotFoundException('Templat notifikasi tidak ditemukan.');
    }

    await this.tplRepository.remove(template);
    this.logger.log(`🗑️ [NotificationTemplate] Templat '${template.title}' berhasil dihapus.`);
    return { success: true, message: `Templat '${template.title}' berhasil dihapus.` };
  }
}
