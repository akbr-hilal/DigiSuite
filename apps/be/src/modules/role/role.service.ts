import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../../core/database/entities/iam/role.entity';
import { RolePermission } from '../../core/database/entities/iam/role-permission.entity';

export interface CreateRoleDto {
  code: string;
  name: string;
  description?: string;
}

export interface UpdateRolePermissionDto {
  moduleCode: string;
  permissionKey: string;
  isAllowed: boolean;
}

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(RolePermission)
    private readonly permissionRepository: Repository<RolePermission>,
  ) {}

  async getAllRoles(): Promise<Role[]> {
    return this.roleRepository.find({
      relations: ['permissions'],
      order: { createdAt: 'ASC' },
    });
  }

  async getRoleById(id: string): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException(`Role dengan ID '${id}' tidak ditemukan.`);
    }

    return role;
  }

  async createRole(dto: CreateRoleDto): Promise<Role> {
    const formattedCode = dto.code.toUpperCase().replace(/\s+/g, '_');
    const existing = await this.roleRepository.findOne({ where: { code: formattedCode } });

    if (existing) {
      throw new BadRequestException(`Role dengan kode '${formattedCode}' sudah ada di database.`);
    }

    const newRole = this.roleRepository.create({
      code: formattedCode,
      name: dto.name,
      description: dto.description || '',
      isSystemDefault: false,
    });

    return this.roleRepository.save(newRole);
  }

  async deleteRole(id: string): Promise<{ success: boolean; message: string }> {
    const role = await this.getRoleById(id);

    if (role.isSystemDefault) {
      throw new BadRequestException(`Role bawaan sistem ('${role.name}') tidak dapat dihapus.`);
    }

    await this.roleRepository.remove(role);
    return { success: true, message: `Role '${role.name}' berhasil dihapus.` };
  }

  async updateRolePermissions(roleId: string, permissions: UpdateRolePermissionDto[]): Promise<Role> {
    const role = await this.getRoleById(roleId);

    // Remove existing permissions for this role
    await this.permissionRepository.delete({ roleId });

    // Save updated permissions
    const newPermissions = permissions.map((p) =>
      this.permissionRepository.create({
        roleId,
        moduleCode: p.moduleCode,
        permissionKey: p.permissionKey,
        isAllowed: p.isAllowed,
      }),
    );

    await this.permissionRepository.save(newPermissions);
    return this.getRoleById(roleId);
  }
}
