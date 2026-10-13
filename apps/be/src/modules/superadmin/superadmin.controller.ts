import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SuperAdminService } from './superadmin.service';
import { Roles } from '../../core/auth/decorators/roles.decorator';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';

@ApiTags('Internal SuperAdmin Console (PT DigitaLink)')
@ApiBearerAuth()
@Controller('superadmin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERADMIN')
export class SuperAdminController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Mendapatkan metrik & grafik pertumbuhan platform DigitaSuite' })
  getDashboard() {
    return this.superAdminService.getDashboardMetrics();
  }

  @Get('tenants')
  @ApiOperation({ summary: 'Melihat seluruh daftar Tenant yang terdaftar beserta Owner' })
  getTenants() {
    return this.superAdminService.getAllTenants();
  }

  @Patch('tenants/:id/status')
  @ApiOperation({ summary: 'Mengaktifkan atau mengnonaktifkan status Tenant' })
  toggleTenantStatus(@Param('id') id: string, @Body() body: { status: 'ACTIVE' | 'INACTIVE' }) {
    return this.superAdminService.toggleTenantStatus(id, body.status);
  }

  @Delete('tenants')
  @ApiOperation({ summary: 'Menghapus seluruh data Tenant dari database' })
  deleteAllTenants() {
    return this.superAdminService.deleteAllTenants();
  }

  @Delete('tenants/:id')
  @ApiOperation({ summary: 'Menghapus Tenant spesifik berdasarkan ID' })
  deleteTenant(@Param('id') id: string) {
    return this.superAdminService.deleteTenant(id);
  }

  @Post('tenants/:id/sync-modules')
  @ApiOperation({ summary: 'Menyinkronkan tanggal expired modul tenant di database dengan paket subskripsi / trial aktif' })
  syncTenantModules(@Param('id') id: string) {
    return this.superAdminService.syncTenantModulesWithPlan(id);
  }

  @Post('tenants/:id/sync-expiry')
  @ApiOperation({ summary: 'Menyesuaikan expired date tenant dengan verifikasi tagihan invoice database dan gateway pembayaran resmi' })
  syncTenantExpiry(@Param('id') id: string) {
    return this.superAdminService.syncTenantExpiryWithGateway(id);
  }

  @Get('team')
  @ApiOperation({ summary: 'Melihat seluruh tim internal PT DigitaLink (SuperAdmin / Internal Support)' })
  getInternalTeam() {
    return this.superAdminService.getInternalTeam();
  }

  @Post('team')
  @ApiOperation({ summary: 'Menambahkan anggota tim internal PT DigitaLink baru (Oleh CEO/SuperAdmin)' })
  addInternalTeamMember(@Body() dto: { name: string; email: string; password?: string; role?: string; phoneNumber?: string }) {
    return this.superAdminService.addInternalTeamMember(dto);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Melihat daftar invoice subskripsi modul tenant dalam Rupiah (IDR)' })
  getInvoices() {
    return this.superAdminService.getAllInvoices();
  }

  @Post('invoices/:id/cancel')
  @ApiOperation({ summary: 'Membatalkan invoice subskripsi tenant & menghitung ulang masa aktif lisensi & modul' })
  cancelInvoice(@Param('id') invoiceId: string, @Body() dto?: { reason?: string }) {
    return this.superAdminService.cancelInvoiceAndRecalculateTenant(invoiceId, dto?.reason);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Melihat log audit aktivitas platform (PDP Compliant)' })
  getAuditLogs() {
    return this.superAdminService.getPdpAuditLogs();
  }

  @Get('payment-config')
  @ApiOperation({ summary: 'Mendapatkan konfigurasi pembayaran & status Vault' })
  getPaymentConfig() {
    return this.superAdminService.getPaymentConfig();
  }

  @Post('payment-config')
  @ApiOperation({ summary: 'Mengubah metode pembayaran & menyimpan Secret Key terenkripsi' })
  updatePaymentConfig(@Body() dto: any) {
    return this.superAdminService.updatePaymentConfig(dto);
  }

  @Get('system/maintenance')
  @ApiOperation({ summary: 'Mendapatkan konfigurasi status pemeliharaan sistem (SuperAdmin)' })
  getMaintenanceStatus() {
    return this.superAdminService.getMaintenanceStatus();
  }

  @Post('system/maintenance')
  @ApiOperation({ summary: 'Mengubah status & level mode pemeliharaan sistem (SuperAdmin)' })
  updateMaintenanceStatus(@Body() dto: any, @Request() req: any) {
    return this.superAdminService.updateMaintenanceStatus(dto, req?.user);
  }
}
