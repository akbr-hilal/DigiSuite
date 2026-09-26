import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessCategory } from '../../core/database/entities/tenant/business-category.entity';

const slugifyCode = (text: string): string => {
  return text
    .toString()
    .toUpperCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^\w\-]+/g, '');
};

@Injectable()
export class BusinessCategoryService {
  private readonly logger = new Logger('BusinessCategoryService');

  constructor(
    @InjectRepository(BusinessCategory)
    private readonly categoryRepository: Repository<BusinessCategory>,
  ) {}

  /**
   * Get all active business categories (For FE Tenant registration & Settings dropdowns)
   */
  async getActiveCategories() {
    return this.categoryRepository.find({
      where: { isActive: true },
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Get all categories including inactive ones (For SuperAdmin Management FE Internal)
   */
  async getAllCategories() {
    return this.categoryRepository.find({
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Create a new business category (SuperAdmin)
   */
  async createCategory(dto: { name: string; code?: string; description?: string; isActive?: boolean }) {
    if (!dto.name || !dto.name.trim()) {
      throw new BadRequestException('Nama kategori sektor bisnis wajib diisi.');
    }

    const name = dto.name.trim();
    const code = dto.code ? slugifyCode(dto.code) : slugifyCode(name);

    const existingName = await this.categoryRepository.findOne({ where: { name } });
    if (existingName) {
      throw new BadRequestException(`Kategori dengan nama '${name}' sudah ada di database.`);
    }

    const existingCode = await this.categoryRepository.findOne({ where: { code } });
    if (existingCode) {
      throw new BadRequestException(`Kategori dengan kode '${code}' sudah ada di database.`);
    }

    const category = this.categoryRepository.create({
      name,
      code,
      description: dto.description || '',
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    const saved = await this.categoryRepository.save(category);
    this.logger.log(`✅ [BusinessCategory] Kategori sektor bisnis baru '${saved.name}' (${saved.code}) tersimpan.`);
    return saved;
  }

  /**
   * Update an existing business category (SuperAdmin)
   */
  async updateCategory(id: string, dto: { name?: string; code?: string; description?: string; isActive?: boolean }) {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Kategori sektor bisnis tidak ditemukan.');
    }

    if (dto.name && dto.name.trim() !== category.name) {
      const newName = dto.name.trim();
      const existing = await this.categoryRepository.findOne({ where: { name: newName } });
      if (existing && existing.id !== id) {
        throw new BadRequestException(`Kategori dengan nama '${newName}' sudah ada.`);
      }
      category.name = newName;
    }

    if (dto.code && dto.code.trim()) {
      const newCode = slugifyCode(dto.code.trim());
      if (newCode !== category.code) {
        const existingCode = await this.categoryRepository.findOne({ where: { code: newCode } });
        if (existingCode && existingCode.id !== id) {
          throw new BadRequestException(`Kategori dengan kode '${newCode}' sudah ada.`);
        }
        category.code = newCode;
      }
    }

    if (dto.description !== undefined) category.description = dto.description;
    if (dto.isActive !== undefined) category.isActive = dto.isActive;

    const updated = await this.categoryRepository.save(category);
    this.logger.log(`✅ [BusinessCategory] Kategori sektor bisnis '${updated.name}' diperbarui.`);
    return updated;
  }

  /**
   * Delete a business category (SuperAdmin)
   */
  async deleteCategory(id: string) {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Kategori sektor bisnis tidak ditemukan.');
    }

    await this.categoryRepository.remove(category);
    this.logger.log(`🗑️ [BusinessCategory] Kategori sektor bisnis '${category.name}' berhasil dihapus.`);
    return { success: true, message: `Kategori '${category.name}' berhasil dihapus.` };
  }
}
