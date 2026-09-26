import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../../core/database/entities/iam/user.entity';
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
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly mailService: MailService,
  ) {}

  async getTeamMembers(tenantId: string) {
    const members = await this.userRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });

    return members.map((m) => ({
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
    }));
  }

  async addTeamMember(tenantId: string, dto: CreateTeamMemberDto) {
    const existing = await this.userRepository.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new BadRequestException(`Email '${dto.email}' sudah terdaftar di sistem. Gunakan email lain.`);
    }

    const randomPassword = generateRandomPassword(8);
    const hashedPassword = await bcrypt.hash(randomPassword, 12);

    const newMember = this.userRepository.create({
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

    const savedMember = await this.userRepository.save(newMember);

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
