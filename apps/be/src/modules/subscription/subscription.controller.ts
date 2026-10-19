import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Request,
  Headers,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { SubscriptionService } from './subscription.service';

@ApiTags('Subscription & Payment Gateway')
@Controller('subscription')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get('current')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Status & Periode Lisensi Subskripsi Tenant' })
  getCurrentSubscription(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.subscriptionService.getCurrentSubscription(tenantId);
  }

  @Get('active-modules')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Daftar Subskripsi Modul Add-on Aktif Tenant' })
  getActiveModuleSubscriptions(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.subscriptionService.getActiveModuleSubscriptions(tenantId);
  }

  @Get('invoices')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Histori Tagihan Invoice Subskripsi Tenant' })
  getInvoices(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.subscriptionService.getInvoices(tenantId);
  }

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Checkout Subskripsi Dual (Tier Plan / Module Add-on / Quota Add-on) & Generate Payment Link' })
  checkout(
    @Request() req: any,
    @Body()
    dto: {
      checkoutType?: 'TIER_PLAN' | 'MODULE_ADDON' | 'ADDON_OUTLET' | 'ADDON_USER';
      planCode?: string;
      moduleCode?: string;
      quantity?: number;
      billingCycle: 'MONTHLY' | 'YEARLY';
      voucherCode?: string;
    },
  ) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    const email = req?.user?.email || 'owner@tenant.id';
    const name = req?.user?.name || 'Owner Tenant';
    return this.subscriptionService.checkout(tenantId, email, name, dto);
  }

  @Post('invoices/:id/sync')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sinkronisasi Status Pembayaran Invoice Langsung ke Gateway Pembayaran' })
  syncInvoiceStatus(@Request() req: any, @Param('id') invoiceId: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.subscriptionService.syncInvoiceStatus(tenantId, invoiceId);
  }

  @Post('cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Batalkan Subskripsi Aktif Tenant (Nonaktifkan Auto-Renewal)' })
  cancelSubscription(@Request() req: any) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.subscriptionService.cancelSubscription(tenantId);
  }

  @Post('invoices/:id/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Batalkan Tagihan Invoice Pending & Menonaktifkan Link Pembayaran' })
  cancelInvoice(@Request() req: any, @Param('id') invoiceId: string) {
    const tenantId = req?.user?.tenantId || 'TNT-KOPI-01';
    return this.subscriptionService.cancelInvoice(tenantId, invoiceId);
  }

  @Post('weselaja-webhook')
  @ApiOperation({ summary: 'Public Callback Receiver Webhook Payment Gateway' })
  handleWeselAjaWebhook(@Request() req: any, @Headers() headers: any, @Body() body: any) {
    return this.subscriptionService.handleWeselAjaWebhook(req, headers, body);
  }
}
