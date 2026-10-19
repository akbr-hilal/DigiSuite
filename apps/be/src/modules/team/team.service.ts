import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../../core/database/entities/iam/user.entity';
import { Subscription } from '../../core/database/entities/tenant/subscription.entity';
import { MailService } from '../../core/mail/mail.service';
import { CreateTeamMemberDto } from './dto/create-team-member.dto';
import { UpdateTeamMemberDto } from './dto/update-team-member.dto';

const generateRandomPassword = (length: number = 8): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let pass = 'DigiPass_';
  for (let i = 0; i < length; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
};

@Injectable()
export class TeamService {
  private readonly logger = new Logger('TeamService');

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Subscription)
    private readonly subRepo: Repository<Subscription>,
    private readonly mailService: MailService,
  ) {}

  async getTenantAllowedUsers(tenantId: string): Promise<number> {
    const sub = await this.subRepo.findOne({
      where: { tenantId },
      relations: ['plan'],
    });

    // Default kuota staf dasar: Trial = 3 akun (Starter), atau Plan.maxEmployees
    const baseQuota = sub?.plan?.maxEmployees ? Number(sub.plan.maxEmployees) : 3;
    const extraUsers = Number(sub?.extraUsers || 0);
    return Math.max(1, baseQuota + extraUsers);
  }

  async getTeamCapacity(tenantId: string) {
    const currentCount = await this.userRepository.count({ where: { tenantId } });
    const maxUsers = await this.getTenantAllowedUsers(tenantId);
    return {
      currentCount,
      maxUsers,
      remaining: Math.max(0, maxUsers - currentCount),
      isLimitReached: currentCount >= maxUsers,
    };
  }

  async getTeamMembers(tenantId: string) {
    const members = await this.userRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });

    const maxUsers = await this.getTenantAllowedUsers(tenantId);

    return {
      members: members.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        phoneNumber: m.phoneNumber,
        role: m.role,
        primaryOutletId: m.primaryOutletId,
        assignedOutletIds: m.assignedOutletIds || (m.primaryOutletId ? [m.primaryOutletId] : []),
        assignedModules: m.assignedModules || ['DIGIPOS'],
        mustChangePassword: m.mustChangePassword,
        createdAt: m.createdAt,
      })),
      totalCount: members.length,
      maxUsers,
    };
  }

  async addTeamMember(tenantId: string, dto: CreateTeamMemberDto) {
    const { savedMember, randomPassword } = await this.dataSource.transaction(async (manager) => {
      // 1. Concurrency Hardening: PostgreSQL Advisory Lock per tenant
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [tenantId]);

      const currentCount = await manager.count(User, { where: { tenantId } });
      const maxUsers = await this.getTenantAllowedUsers(tenantId);

      if (currentCount >= maxUsers) {
        throw new BadRequestException(
          `Gagal menambah staf. Batas kuota akun pengguna telah mencapai batas maksimal (${currentCount}/${maxUsers} Pengguna). Silakan beli Add-On Kuota Staf atau upgrade paket lisensi Anda di DigitaSuite Store.`
        );
      }

      const existing = await manager.findOne(User, { where: { email: dto.email } });
      if (existing) {
        throw new BadRequestException(`Email '${dto.email}' sudah terdaftar di sistem. Gunakan email lain.`);
      }

      const generatedPassword = generateRandomPassword(8);
      const hashedPassword = await bcrypt.hash(generatedPassword, 12);

      const newMember = manager.create(User, {
        tenantId,
        name: dto.name,
        email: dto.email,
        password: hashedPassword,
        phoneNumber: dto.phoneNumber || '',
        role: dto.role,
        primaryOutletId: dto.primaryOutletId,
        assignedOutletIds: dto.assignedOutletIds || (dto.primaryOutletId ? [dto.primaryOutletId] : []),
        assignedModules: dto.assignedModules || ['DIGIPOS'],
        mustChangePassword: true, // 🚨 User MUST change password upon first login
      });

      const member = await manager.save(newMember);
      return { savedMember: member, randomPassword: generatedPassword };
    });

    // Send Welcome Email with Temporary Password directly to newly added Staff
    await this.mailService.sendStaffWelcomeEmail(
      savedMember.email,
      savedMember.name,
      randomPassword,
      savedMember.role
    );

    this.logger.log(
      `📧 [Team Management] Staf baru '${savedMember.name}' tersimpan dengan Cabang Utama '${savedMember.primaryOutletId || 'Semua Cabang'}'. Kata sandi dikirim via email ke: ${savedMember.email}`
    );

    return {
      success: true,
      message: `Anggota tim '${savedMember.name}' berhasil ditambahkan. Email berisi kata sandi sementara telah dikirimkan ke ${savedMember.email}.`,
      user: {
        id: savedMember.id,
        name: savedMember.name,
        email: savedMember.email,
        role: savedMember.role,
        primaryOutletId: savedMember.primaryOutletId,
        mustChangePassword: true,
      },
    };
  }

  async updateTeamMember(tenantId: string, id: string, dto: UpdateTeamMemberDto) {
    const member = await this.userRepository.findOne({ where: { id, tenantId } });
    if (!member) {
      throw new NotFoundException('Anggota tim tidak ditemukan.');
    }

    if (dto.name) member.name = dto.name;
    if (dto.phoneNumber !== undefined) member.phoneNumber = dto.phoneNumber;
    if (dto.role) member.role = dto.role;
    if (dto.primaryOutletId !== undefined) {
      member.primaryOutletId = dto.primaryOutletId;
      member.assignedOutletIds = dto.primaryOutletId ? [dto.primaryOutletId] : [];
    }
    if (dto.assignedModules !== undefined) {
      member.assignedModules = dto.assignedModules;
    }

    const updated = await this.userRepository.save(member);
    this.logger.log(`✏️ [Team Management] Profil staf '${updated.name}' berhasil diperbarui (Cabang: ${updated.primaryOutletId || 'Semua Cabang'}, Modul: ${updated.assignedModules?.join(', ')}).`);

    return {
      success: true,
      message: `Profil staf '${updated.name}' berhasil diperbarui.`,
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        primaryOutletId: updated.primaryOutletId,
        assignedOutletIds: updated.assignedOutletIds,
        assignedModules: updated.assignedModules || ['DIGIPOS'],
        mustChangePassword: updated.mustChangePassword,
      },
    };
  }

  async deleteTeamMember(tenantId: string, id: string) {
    const member = await this.userRepository.findOne({ where: { id, tenantId } });
    if (!member) {
      throw new NotFoundException('Anggota tim tidak ditemukan.');
    }

    if (member.role === 'OWNER') {
      throw new BadRequestException('Akun Pemilik (Owner) tidak dapat dihapus dari tim.');
    }

    await this.userRepository.remove(member);
    return { success: true, message: 'Anggota tim berhasil dihapus.' };
  }
}
