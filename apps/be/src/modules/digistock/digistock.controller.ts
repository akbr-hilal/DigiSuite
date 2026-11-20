import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequireModule } from '../../core/auth/decorators/require-module.decorator';
import { ModuleCode } from '../../core/database/entities/tenant/tenant-subscription.entity';
import {
  DigiStockService,
  AdjustStockDto,
  CreateStockTransferDto,
  CreateSupplierDto,
  UpdateSupplierDto,
  CreatePurchaseOrderDto,
  ReceivePurchaseOrderDto,
  ImportStockExcelDto,
} from './digistock.service';

@ApiTags('Module 2: DigiStock (Manajemen Persediaan & Multi-Branch Gudang)')
@ApiBearerAuth('JWT-auth')
@Controller('digistock')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@RequireModule(ModuleCode.DIGISTOCK)
export class DigiStockController {
  constructor(private readonly digiStockService: DigiStockService) {}

  // 1. Inventory Summary (Multi-Branch Scoped)
  @Get('summary')
  async getSummary(@Req() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req.user.tenantId;
    const userRole = req.user.role;
    const isOwnerOrAdmin = userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    let effectiveOutletId = outletId;
    if (!isOwnerOrAdmin) {
      effectiveOutletId = req.user.primaryOutletId || outletId;
    }
    return this.digiStockService.getInventorySummary(tenantId, effectiveOutletId);
  }

  // 2. Inventory Stock Items (Multi-Branch Scoped)
  @Get('items')
  async getStockItems(
    @Req() req: any,
    @Query('outletId') outletId?: string,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: string,
  ) {
    const tenantId = req.user.tenantId;
    const userRole = req.user.role;
    const isOwnerOrAdmin = userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    let effectiveOutletId = outletId;
    if (!isOwnerOrAdmin) {
      effectiveOutletId = req.user.primaryOutletId || outletId;
    }
    return this.digiStockService.getStockItems(tenantId, {
      outletId: effectiveOutletId,
      search,
      categoryId,
      status,
    });
  }

  // 3. Stock Movements / Kartu Stok
  @Get('movements')
  async getMovements(
    @Req() req: any,
    @Query('outletId') outletId?: string,
    @Query('productId') productId?: string,
    @Query('type') type?: string,
    @Query('reason') reason?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const tenantId = req.user.tenantId;
    const userRole = req.user.role;
    const isOwnerOrAdmin = userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    let effectiveOutletId = outletId;
    if (!isOwnerOrAdmin) {
      effectiveOutletId = req.user.primaryOutletId || outletId;
    }
    return this.digiStockService.getStockMovements(tenantId, {
      outletId: effectiveOutletId,
      productId,
      type,
      reason,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 50,
    });
  }

  // 4. Stock Adjustment / Opname
  @Post('adjust')
  async adjustStock(@Req() req: any, @Body() dto: AdjustStockDto) {
    const tenantId = req.user.tenantId;
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Pengguna DigiStock';
    return this.digiStockService.adjustStock(tenantId, userId, userName, dto);
  }

  // ===========================================================================
  // 5. Inter-Branch Transfers REST API
  // ===========================================================================
  @Get('transfers')
  async getTransfers(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('fromOutletId') fromOutletId?: string,
    @Query('toOutletId') toOutletId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.getTransfers(tenantId, {
      status,
      fromOutletId,
      toOutletId,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Post('transfers')
  async createTransfer(@Req() req: any, @Body() dto: CreateStockTransferDto) {
    const tenantId = req.user.tenantId;
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Petugas Gudang';
    return this.digiStockService.createTransfer(tenantId, userId, userName, dto);
  }

  @Get('transfers/:id')
  async getTransferById(@Req() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.getTransferById(tenantId, id);
  }

  @Put('transfers/:id/ship')
  async shipTransfer(@Req() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId;
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Petugas Gudang';
    return this.digiStockService.shipTransfer(tenantId, id, userId, userName);
  }

  @Put('transfers/:id/receive')
  async receiveTransfer(@Req() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId;
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Petugas Gudang';
    return this.digiStockService.receiveTransfer(tenantId, id, userId, userName);
  }

  @Put('transfers/:id/cancel')
  async cancelTransfer(@Req() req: any, @Param('id') id: string, @Body('reason') reason?: string) {
    const tenantId = req.user.tenantId;
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Petugas Gudang';
    return this.digiStockService.cancelTransfer(tenantId, id, userId, userName, reason);
  }

  // ===========================================================================
  // 6. Suppliers REST API
  // ===========================================================================
  @Get('suppliers')
  async getSuppliers(
    @Req() req: any,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('isActive') isActive?: string,
  ) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.getSuppliers(tenantId, {
      search,
      category,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
    });
  }

  @Post('suppliers')
  async createSupplier(@Req() req: any, @Body() dto: CreateSupplierDto) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.createSupplier(tenantId, dto);
  }

  @Put('suppliers/:id')
  async updateSupplier(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateSupplierDto) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.updateSupplier(tenantId, id, dto);
  }

  @Delete('suppliers/:id')
  async deleteSupplier(@Req() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.deleteSupplier(tenantId, id);
  }

  // ===========================================================================
  // 7. Purchase Orders & Receiving REST API
  // ===========================================================================
  @Get('purchase-orders')
  async getPurchaseOrders(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('supplierId') supplierId?: string,
    @Query('outletId') outletId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.getPurchaseOrders(tenantId, {
      status,
      supplierId,
      outletId,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Post('purchase-orders')
  async createPurchaseOrder(@Req() req: any, @Body() dto: CreatePurchaseOrderDto) {
    const tenantId = req.user.tenantId;
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Petugas Pengadaan';
    return this.digiStockService.createPurchaseOrder(tenantId, userId, userName, dto);
  }

  @Get('purchase-orders/:id')
  async getPurchaseOrderById(@Req() req: any, @Param('id') id: string) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.getPurchaseOrderById(tenantId, id);
  }

  @Put('purchase-orders/:id/receive')
  async receivePurchaseOrder(@Req() req: any, @Param('id') id: string, @Body() dto: ReceivePurchaseOrderDto) {
    const tenantId = req.user.tenantId;
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Petugas Penerimaan';
    return this.digiStockService.receivePurchaseOrder(tenantId, id, userId, userName, dto);
  }

  // ===========================================================================
  // 8. Multi-Branch Consolidation & Stock Detection (Owner & Admin View)
  // ===========================================================================
  @Get('consolidation')
  async getConsolidation(@Req() req: any) {
    const tenantId = req.user.tenantId;
    const userRole = req.user.role;
    const isOwnerOrAdmin =
      userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    if (!isOwnerOrAdmin) {
      throw new ForbiddenException('Akses laporan konsolidasi multi-cabang hanya untuk Owner dan Admin.');
    }
    return this.digiStockService.getConsolidationReport(tenantId);
  }

  // ===========================================================================
  // 9. Batch Excel Stock Import (Admin Gudang & Owner)
  // ===========================================================================
  @Post('import-excel')
  async importExcel(@Req() req: any, @Body() dto: ImportStockExcelDto) {
    const tenantId = req.user.tenantId;
    const userRole = req.user.role;
    const isAllowed =
      userRole === 'OWNER' ||
      userRole === 'ADMIN' ||
      userRole === 'GUDANG' ||
      userRole === 'SUPERADMIN';
    if (!isAllowed) {
      throw new ForbiddenException('Hanya Admin Gudang dan Owner yang memiliki akses impor data inventaris.');
    }
    const userId = req.user.userId || req.user.id || req.user.sub;
    const userName = req.user.name || req.user.email || 'Petugas Gudang';
    return this.digiStockService.importStockItemsFromExcel(tenantId, userId, userName, dto);
  }

  // ===========================================================================
  // 10. Analytics: Product Movement (Fast, Slow & Dead Stock)
  // ===========================================================================
  @Get('analytics/product-movement')
  async getProductMovement(@Req() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.getProductMovementAnalysis(tenantId, outletId);
  }

  // ===========================================================================
  // 11. Analytics: Purchase Order Delivery SLA Performance
  // ===========================================================================
  @Get('analytics/po-delivery-performance')
  async getPoDeliveryPerformance(@Req() req: any) {
    const tenantId = req.user.tenantId;
    return this.digiStockService.getPurchaseOrderDeliveryPerformance(tenantId);
  }
}
