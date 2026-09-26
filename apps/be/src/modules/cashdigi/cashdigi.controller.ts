import { Controller, Get, Post, Delete, Body, Param, Query, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '../../core/auth/decorators/roles.decorator';
import { Permissions } from '../../core/auth/decorators/permissions.decorator';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequireModule } from '../../core/auth/decorators/require-module.decorator';
import { ModuleCode } from '../../core/database/entities/tenant/tenant-subscription.entity';
import { CashDigiService, CreateCashDigiTxDto } from './cashdigi.service';

@ApiTags('Module 3: CashDigi (Pencatatan Keuangan & Scan OCR)')
@ApiBearerAuth()
@Controller('cashdigi')
@UseGuards(RolesGuard, PermissionsGuard)
@RequireModule(ModuleCode.CASHDIGI)
export class CashDigiController {
  constructor(private readonly cashDigiService: CashDigiService) {}

  @Get('overview')
  @Roles('OWNER', 'FINANCE', 'ADMIN', 'SUPERADMIN')
  @Permissions('cashdigi:view_financial_report')
  @ApiOperation({ summary: 'Mendapatkan ringkasan arus kas & laba rugi real-time' })
  getOverview(@Request() req: any, @Query('outletId') outletId?: string) {
    const tenantId = req?.user?.tenantId || 'DEFAULT_TENANT';
    const userRole = req?.user?.role;
    const isOwnerOrAdmin = userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'SUPERADMIN';

    // RBAC: Only OWNER, ADMIN, SUPERADMIN can view consolidated ALL branches
    let effectiveOutletId = outletId;
    if (!isOwnerOrAdmin) {
      effectiveOutletId = req?.user?.primaryOutletId || outletId;
    }

    return this.cashDigiService.getFinanceOverview(tenantId, effectiveOutletId);
  }

  @Get('transactions')
  @Roles('OWNER', 'FINANCE', 'ADMIN', 'SUPERADMIN')
  @Permissions('cashdigi:view_financial_report')
  @ApiOperation({ summary: 'Mendapatkan daftar mutasi transaksi buku kas' })
  getTransactions(
    @Request() req: any,
    @Query('type') type?: string,
    @Query('category') category?: string,
    @Query('outletId') outletId?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    const tenantId = req?.user?.tenantId || 'DEFAULT_TENANT';
    const userRole = req?.user?.role;
    const isOwnerOrAdmin = userRole === 'OWNER' || userRole === 'ADMIN' || userRole === 'SUPERADMIN';

    // RBAC: Only OWNER, ADMIN, SUPERADMIN can view consolidated ALL branches
    let effectiveOutletId = outletId;
    if (!isOwnerOrAdmin) {
      effectiveOutletId = req?.user?.primaryOutletId || outletId;
    }

    return this.cashDigiService.getTransactions(tenantId, {
      type,
      category,
      outletId: effectiveOutletId,
      search,
      startDate,
      endDate,
      page,
      limit,
    });
  }

  @Post('transactions')
  @Roles('OWNER', 'FINANCE', 'ADMIN', 'SUPERADMIN')
  @Permissions('cashdigi:journal_entry')
  @ApiOperation({ summary: 'Mencatat transaksi kas masuk / keluar manual' })
  createTransaction(@Request() req: any, @Body() dto: CreateCashDigiTxDto) {
    const tenantId = req?.user?.tenantId || 'DEFAULT_TENANT';
    const userId = req?.user?.id;
    const userName = req?.user?.name || req?.user?.email;
    return this.cashDigiService.createTransaction(tenantId, userId, userName, dto);
  }

  @Delete('transactions/:id')
  @Roles('OWNER', 'FINANCE', 'ADMIN', 'SUPERADMIN')
  @Permissions('cashdigi:journal_entry')
  @ApiOperation({ summary: 'Menghapus catatan transaksi kas manual' })
  deleteTransaction(@Request() req: any, @Param('id') id: string) {
    const tenantId = req?.user?.tenantId || 'DEFAULT_TENANT';
    return this.cashDigiService.deleteTransaction(tenantId, id);
  }

  @Post('ocr-scan')
  @Roles('OWNER', 'FINANCE', 'ADMIN', 'SUPERADMIN')
  @Permissions('cashdigi:journal_entry')
  @ApiOperation({ summary: 'Scan OCR struk/nota fisik dan catat otomatis ke jurnal' })
  processReceiptOcr(@Request() req: any, @Body() dto: any) {
    const tenantId = req?.user?.tenantId || 'DEFAULT_TENANT';
    const userId = req?.user?.id;
    const userName = req?.user?.name || req?.user?.email;
    return this.cashDigiService.processInvoiceOCR(tenantId, userId, userName, dto);
  }
}
