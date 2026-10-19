import { Controller, Get, Post, Put, Delete, Body, Param, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse } from '@nestjs/swagger';
import { TeamService } from './team.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';
import { CreateTeamMemberDto } from './dto/create-team-member.dto';
import { UpdateTeamMemberDto } from './dto/update-team-member.dto';

@ApiTags('Tenant Team & Member Management')
@ApiBearerAuth('JWT-auth')
@Controller('team')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER', 'ADMIN', 'SUPERADMIN')
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar anggota tim / staf tenant' })
  @ApiResponse({ status: 200, description: 'Daftar anggota tim berhasil diambil.' })
  getTeamMembers(@Request() req: any) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.teamService.getTeamMembers(tenantId);
  }

  @Get('capacity')
  @ApiOperation({ summary: 'Mendapatkan kapasitas dan sisa kuota staf tenant' })
  @ApiResponse({ status: 200, description: 'Informasi kuota staf berhasil diambil.' })
  getTeamCapacity(@Request() req: any) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.teamService.getTeamCapacity(tenantId);
  }

  @Post()
  @ApiOperation({ summary: 'Menambahkan anggota tim baru & buat password random sementara' })
  @ApiResponse({ status: 201, description: 'Anggota tim berhasil ditambahkan dan password sementara dibuat.' })
  addTeamMember(@Request() req: any, @Body() dto: CreateTeamMemberDto) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.teamService.addTeamMember(tenantId, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Memperbarui profil staf, peran, dan mutasi cabang penugasan' })
  @ApiParam({ name: 'id', description: 'ID User Staf' })
  updateTeamMember(@Request() req: any, @Param('id') id: string, @Body() dto: UpdateTeamMemberDto) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.teamService.updateTeamMember(tenantId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Hapus anggota tim' })
  @ApiParam({ name: 'id', description: 'ID User Staf' })
  deleteTeamMember(@Request() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.teamService.deleteTeamMember(tenantId, id);
  }
}
