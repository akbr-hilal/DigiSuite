import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiParam, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';
import { Permissions } from '../../core/auth/decorators/permissions.decorator';
import { RequireModule } from '../../core/auth/decorators/require-module.decorator';
import { ModuleCode } from '../../core/database/entities/tenant/tenant-subscription.entity';
import { DigiPosService } from './digipos.service';
import { CreatePosCategoryDto, UpdatePosCategoryDto } from './dto/create-pos-category.dto';
import { CreatePosProductDto, UpdatePosProductDto } from './dto/create-pos-product.dto';
import { CreatePosCustomerDto } from './dto/create-pos-customer.dto';
import { OpenPosShiftDto, ClosePosShiftDto } from './dto/create-pos-shift.dto';
import { CreatePosOrderDto } from './dto/create-pos-order.dto';
import { CreatePosModifierGroupDto, UpdatePosModifierGroupDto } from './dto/create-pos-modifier.dto';

@ApiTags('Module 1: DigiPoS (Kasir Cloud AI & Point of Sale)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@RequireModule(ModuleCode.DIGIPOS)
@Controller('digipos')
export class DigiPosController {
  constructor(private readonly digiPosService: DigiPosService) { }

  // ---------------------------------------------------------------------------
  // DASHBOARD METRICS
  // ---------------------------------------------------------------------------
  @Get('dashboard')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({
    summary: 'Dapatkan Ringkasan Performa Dashboard POS',
    description: 'Menampilkan total omset, jumlah transaksi completed, total produk, dan riwayat pesanan terbaru.',
  })
  @ApiQuery({ name: 'outletId', required: false, description: 'ID Cabang/Outlet spesifik' })
  @ApiResponse({ status: 200, description: 'Metrics dashboard POS berhasil diambil.' })
  getDashboard(@Request() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getDashboard(tenantId, outletId);
  }

  @Post('seed-sample-data')
  @Roles('OWNER', 'ADMIN', 'SUPERADMIN')
  @ApiOperation({
    summary: 'Muat Data Contoh Sampel Toko (F&B / Kopi)',
    description: 'Menyuntikkan kategori menu, produk, stok awal gudang, saldo kas awal, dan 2 transaksi simulasi agar dashboard dan kasir langsung siap digunakan.',
  })
  @ApiResponse({ status: 200, description: 'Data sampel berhasil dimuat.' })
  seedSampleData(@Request() req: any, @Body('outletId') outletId?: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    const userId = req?.user?.id;
    const userName = req?.user?.name;
    return this.digiPosService.seedSampleData(tenantId, outletId, userId, userName);
  }

  @Get('consolidated/overview')
  @Roles('OWNER', 'ADMIN', 'KASIR', 'SUPERADMIN')
  @ApiOperation({
    summary: 'Executive Overview Konsolidasi Multi-Cabang',
    description: 'Menampilkan status shift aktif tiap outlet, breakdown omset per outlet, produk paling laku, pelanggan paling sering belanja, dan riwayat pesanan terkonsolidasi.',
  })
  @ApiResponse({ status: 200, description: 'Overview konsolidasi berhasil diambil.' })
  getConsolidatedOverview(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getConsolidatedOverview(tenantId);
  }

  // ---------------------------------------------------------------------------
  // KATEGORI PRODUK POS
  // ---------------------------------------------------------------------------
  @Get('categories')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Daftar Kategori Produk POS' })
  getCategories(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getCategories(tenantId);
  }

  @Post('categories')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Tambah Kategori Produk POS Baru' })
  createCategory(@Request() req: any, @Body() dto: CreatePosCategoryDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.createCategory(tenantId, dto);
  }

  @Put('categories/:id')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Update Kategori Produk POS' })
  @ApiParam({ name: 'id', description: 'ID Kategori' })
  updateCategory(@Request() req: any, @Param('id') id: string, @Body() dto: UpdatePosCategoryDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.updateCategory(tenantId, id, dto);
  }

  @Delete('categories/:id')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Hapus Kategori Produk POS' })
  @ApiParam({ name: 'id', description: 'ID Kategori' })
  deleteCategory(@Request() req: any, @Param('id') id: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.deleteCategory(tenantId, id);
  }

  // ---------------------------------------------------------------------------
  // PRODUK POS
  // ---------------------------------------------------------------------------
  @Get('products')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Daftar Katalog Produk POS' })
  @ApiQuery({ name: 'outletId', required: false, description: 'ID Cabang' })
  @ApiQuery({ name: 'categoryId', required: false, description: 'ID Kategori' })
  getProducts(
    @Request() req: any,
    @Query('outletId') outletId?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getProducts(tenantId, outletId, categoryId);
  }

  @Get('products/template-excel')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Unduh Template Excel Resmi Import Produk Massal' })
  getExcelTemplate(@Request() req: any) {
    return this.digiPosService.getExcelTemplate();
  }

  @Post('products/import-excel')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Import Produk & Stok Massal via File Excel / JSON' })
  @ApiQuery({ name: 'outletId', required: false, description: 'ID Cabang' })
  importProductsFromExcel(@Request() req: any, @Body() body: any, @Query('outletId') queryOutletId?: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    const rows = Array.isArray(body) ? body : body?.rows || [];
    const outletId = body?.outletId || queryOutletId;
    return this.digiPosService.importProductsFromExcel(tenantId, rows, outletId);
  }

  @Post('products')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Tambah Produk POS Baru' })
  createProduct(@Request() req: any, @Body() dto: CreatePosProductDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.createProduct(tenantId, dto);
  }

  @Put('products/:id')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Update Detail Produk POS' })
  @ApiParam({ name: 'id', description: 'ID Produk' })
  updateProduct(@Request() req: any, @Param('id') id: string, @Body() dto: UpdatePosProductDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.updateProduct(tenantId, id, dto);
  }

  @Delete('products/:id')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Nonaktifkan Produk POS' })
  @ApiParam({ name: 'id', description: 'ID Produk' })
  deleteProduct(@Request() req: any, @Param('id') id: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.deleteProduct(tenantId, id);
  }

  // ---------------------------------------------------------------------------
  // MODIFIERS & VARIANTS PRODUK
  // ---------------------------------------------------------------------------
  @Get('modifiers')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Daftar Grup Modifier & Opsi Varian' })
  getModifierGroups(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getModifierGroups(tenantId);
  }

  @Post('modifiers')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Tambah Grup Modifier & Opsi Baru' })
  createModifierGroup(@Request() req: any, @Body() dto: CreatePosModifierGroupDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.createModifierGroup(tenantId, dto);
  }

  @Put('modifiers/:id')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Update Grup Modifier & Opsi' })
  @ApiParam({ name: 'id', description: 'ID Grup Modifier' })
  updateModifierGroup(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdatePosModifierGroupDto,
  ) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.updateModifierGroup(tenantId, id, dto);
  }

  @Delete('modifiers/:id')
  @Roles('OWNER', 'SUPERADMIN')
  @ApiOperation({ summary: 'Hapus Grup Modifier' })
  @ApiParam({ name: 'id', description: 'ID Grup Modifier' })
  deleteModifierGroup(@Request() req: any, @Param('id') id: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.deleteModifierGroup(tenantId, id);
  }

  // ---------------------------------------------------------------------------
  // SHIFT KASIR LOGS & HISTORY
  // ---------------------------------------------------------------------------
  @Get('shifts/active')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Cek Status Shift Kasir Aktif' })
  @ApiQuery({ name: 'outletId', required: false })
  getActiveShift(@Request() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    const cashierId = req?.user?.id || 'usr-cashier';
    return this.digiPosService.getActiveShift(tenantId, cashierId, outletId);
  }

  @Get('shifts/history')
  @Permissions('digipos:open_shift')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Dapatkan Riwayat Sesi Shift Kasir & Rekonsiliasi Kas' })
  @ApiQuery({ name: 'outletId', required: false, description: 'ID Outlet' })
  getShiftHistory(@Request() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getShiftHistory(tenantId, outletId);
  }

  @Post('shifts/open')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @Permissions('digipos:open_shift')
  @ApiOperation({ summary: 'Buka Shift Kasir Baru (Open Shift)' })
  openShift(@Request() req: any, @Body() dto: OpenPosShiftDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    const cashierId = req?.user?.id || 'usr-cashier';
    const cashierName = req?.user?.name || req?.user?.email || 'Kasir';
    return this.digiPosService.openShift(tenantId, cashierId, cashierName, dto);
  }

  @Post('shifts/:id/close')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @Permissions('digipos:open_shift')
  @ApiOperation({ summary: 'Tutup Shift Kasir (Close Shift)' })
  @ApiParam({ name: 'id', description: 'ID Shift' })
  closeShift(@Request() req: any, @Param('id') id: string, @Body() dto: ClosePosShiftDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.closeShift(tenantId, id, dto);
  }

  // ---------------------------------------------------------------------------
  // PELANGGAN & KASBON
  // ---------------------------------------------------------------------------
  @Get('customers')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Daftar Pelanggan Terdaftar' })
  getCustomers(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getCustomers(tenantId);
  }

  @Post('customers')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Tambah Pelanggan Baru' })
  createCustomer(@Request() req: any, @Body() dto: CreatePosCustomerDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.createCustomer(tenantId, dto);
  }

  // ---------------------------------------------------------------------------
  // TRANSAKSI ORDER POS & VOID
  // ---------------------------------------------------------------------------
  @Get('orders')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @ApiOperation({ summary: 'Daftar Riwayat Transaksi Order POS' })
  @ApiQuery({ name: 'outletId', required: false })
  getOrders(@Request() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getOrders(tenantId, outletId);
  }

  @Post('orders')
  @Roles('OWNER', 'KASIR', 'SUPERADMIN')
  @Permissions('digipos:checkout')
  @ApiOperation({ summary: 'Proses Checkout Transaksi Kasir Baru' })
  createOrder(@Request() req: any, @Body() dto: CreatePosOrderDto) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    const userId = req?.user?.id || 'usr-cashier';
    const userName = req?.user?.name || req?.user?.email || 'Kasir';
    return this.digiPosService.createOrder(tenantId, userId, userName, dto);
  }

  @Post('orders/:id/void')
  @Roles('OWNER', 'ADMIN', 'SUPERADMIN')
  @Permissions('digipos:void_order')
  @ApiOperation({ summary: 'Void / Membatalkan Struk Transaksi POS' })
  @ApiParam({ name: 'id', description: 'ID Transaksi Order' })
  voidOrder(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: { reason?: string },
  ) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.voidOrder(tenantId, id, dto?.reason);
  }

  // ---------------------------------------------------------------------------
  // PROMO & COUPON MANAGEMENT FOR POS
  // ---------------------------------------------------------------------------
  @Get('promos')
  @ApiOperation({ summary: 'Daftar Promo & Kupon POS Tenant' })
  getPromos(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getPromos(tenantId);
  }

  @Post('promos')
  @Permissions('digipos:apply_discount')
  @ApiOperation({ summary: 'Buat Promo & Voucher Toko Baru' })
  createPromo(@Request() req: any, @Body() dto: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.createPromo(tenantId, dto);
  }

  @Put('promos/:id')
  @Permissions('digipos:apply_discount')
  @ApiOperation({ summary: 'Update Data Promo POS' })
  updatePromo(@Request() req: any, @Param('id') id: string, @Body() dto: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.updatePromo(tenantId, id, dto);
  }

  @Delete('promos/:id')
  @Permissions('digipos:apply_discount')
  @ApiOperation({ summary: 'Hapus Promo POS' })
  deletePromo(@Request() req: any, @Param('id') id: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.deletePromo(tenantId, id);
  }

  @Post('promos/validate')
  @ApiOperation({ summary: 'Validasi Kode Kupon / Voucher Kasir POS' })
  validateCoupon(@Request() req: any, @Body() dto: { code: string; subtotal: number }) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.validateCoupon(tenantId, dto.code, dto.subtotal);
  }

  // ---------------------------------------------------------------------------
  // TABLE MANAGEMENT FOR F&B DINE-IN
  // ---------------------------------------------------------------------------
  @Get('tables')
  @ApiOperation({ summary: 'Daftar Denah Meja Restaurant / F&B' })
  getTables(@Request() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getTables(tenantId, outletId);
  }

  @Post('tables')
  @ApiOperation({ summary: 'Buat Meja Restoran Baru' })
  createTable(@Request() req: any, @Body() dto: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.createTable(tenantId, dto);
  }

  @Put('tables/:id')
  @ApiOperation({ summary: 'Update Data Status Meja' })
  updateTable(@Request() req: any, @Param('id') id: string, @Body() dto: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.updateTable(tenantId, id, dto);
  }

  @Delete('tables/:id')
  @ApiOperation({ summary: 'Hapus Meja Restoran' })
  deleteTable(@Request() req: any, @Param('id') id: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.deleteTable(tenantId, id);
  }

  @Post('tables/move')
  @ApiOperation({ summary: 'Pindah Meja Pesanan (Move Table)' })
  moveTable(@Request() req: any, @Body() dto: { fromTableId: string; toTableId: string }) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.moveTable(tenantId, dto.fromTableId, dto.toTableId);
  }

  // ---------------------------------------------------------------------------
  // CUSTOMER DEBT & KASBON MANAGEMENT
  // ---------------------------------------------------------------------------
  @Get('debts')
  @ApiOperation({ summary: 'Daftar Piutang / Kasbon Pelanggan Toko' })
  getDebts(
    @Request() req: any,
    @Query('status') status?: string,
    @Query('customerId') customerId?: string,
    @Query('search') search?: string,
  ) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getDebts(tenantId, { status, customerId, search });
  }

  @Get('debts/:id')
  @ApiOperation({ summary: 'Detail Record Kasbon & Histori Cicilan' })
  getDebtDetail(@Request() req: any, @Param('id') id: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.digiPosService.getDebtDetail(tenantId, id);
  }

  @Post('debts/:id/pay')
  @ApiOperation({ summary: 'Bayar / Cicil Kasbon Pelanggan' })
  payDebt(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: { amount: number; method: string; notes?: string },
  ) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    const cashierId = req?.user?.id;
    return this.digiPosService.payDebt(tenantId, id, cashierId, dto);
  }
}
