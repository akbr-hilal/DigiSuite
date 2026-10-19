import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse } from '@nestjs/swagger';
import { OutletService } from './outlet.service';
import { CreateOutletDto, UpdateOutletDto } from './dto/create-outlet.dto';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';

@ApiTags('Tenant: Multi-Outlet / Cabang Usaha')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('outlets')
export class OutletController {
  constructor(private readonly outletService: OutletService) {}

  @Get()
  @ApiOperation({
    summary: 'Dapatkan Daftar Cabang / Outlet Tenant',
    description: 'Menampilkan seluruh cabang aktif milik tenant beserta batas maksimal kuota subskripsi.',
  })
  @ApiResponse({ status: 200, description: 'Daftar cabang berhasil diambil.' })
  async getTenantOutlets(@Request() req: any) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.outletService.getTenantOutlets(tenantId);
  }

  @Get('all')
  @ApiOperation({
    summary: 'Dapatkan Seluruh Cabang (SuperAdmin Only)',
    description: 'Menampilkan seluruh cabang dari semua tenant untuk monitoring SuperAdmin.',
  })
  @ApiResponse({ status: 200, description: 'Seluruh cabang tenant berhasil diambil.' })
  async getAllOutletsForSuperAdmin() {
    return this.outletService.getAllOutletsForSuperAdmin();
  }

  @Post()
  @ApiOperation({
    summary: 'Tambah Cabang / Outlet Baru',
    description: 'Menambahkan cabang baru untuk tenant dengan mengecek batas kuota maxOutlets pada paket subskripsi aktif.',
  })
  @ApiResponse({ status: 201, description: 'Cabang baru berhasil dibuat.' })
  async createOutlet(@Request() req: any, @Body() dto: CreateOutletDto) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.outletService.createOutlet(tenantId, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Data Cabang / Outlet' })
  @ApiParam({ name: 'id', description: 'ID Cabang' })
  @ApiResponse({ status: 200, description: 'Data cabang berhasil diperbarui.' })
  async updateOutlet(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateOutletDto,
  ) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.outletService.updateOutlet(tenantId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Hapus / Nonaktifkan Cabang' })
  @ApiParam({ name: 'id', description: 'ID Cabang' })
  @ApiResponse({ status: 200, description: 'Cabang berhasil dihapus atau dinonaktifkan.' })
  async deleteOutlet(@Request() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    return this.outletService.deleteOutlet(tenantId, id);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Aktifkan Kembali Cabang Nonaktif' })
  @ApiParam({ name: 'id', description: 'ID Cabang' })
  @ApiResponse({ status: 200, description: 'Cabang berhasil diaktifkan kembali.' })
  async restoreOutlet(@Request() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId || 'TNT-KOPI-01';
    const outlet = await this.outletService.restoreOutlet(tenantId, id);
    return {
      success: true,
      message: `Cabang '${outlet.name}' berhasil diaktifkan kembali.`,
      outlet,
    };
  }
}
