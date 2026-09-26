import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RoleService, CreateRoleDto, UpdateRolePermissionDto } from './role.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';

@ApiTags('IAM Role & Permissions')
@Controller('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @ApiOperation({ summary: 'Mendapatkan seluruh daftar role sistem & matriks izin' })
  async getAllRoles() {
    return this.roleService.getAllRoles();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Mendapatkan detail role & permission spesifik' })
  async getRoleById(@Param('id') id: string) {
    return this.roleService.getRoleById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Membuat role sistem kustom baru (SuperAdmin Only)' })
  async createRole(@Body() dto: CreateRoleDto) {
    return this.roleService.createRole(dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menghapus role kustom (SuperAdmin Only)' })
  async deleteRole(@Param('id') id: string) {
    return this.roleService.deleteRole(id);
  }

  @Put(':id/permissions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Memperbarui matriks izin fitur untuk role (SuperAdmin Only)' })
  async updateRolePermissions(
    @Param('id') id: string,
    @Body() body: { permissions: UpdateRolePermissionDto[] },
  ) {
    return this.roleService.updateRolePermissions(id, body.permissions || []);
  }
}
