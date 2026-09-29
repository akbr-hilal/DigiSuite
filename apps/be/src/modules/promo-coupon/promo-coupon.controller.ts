import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PromoCouponService } from './promo-coupon.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';

@ApiTags('Promo Coupons & Discount Management')
@Controller('promo-coupons')
export class PromoCouponController {
  constructor(private readonly promoService: PromoCouponService) {}

  @Get('validate')
  @ApiOperation({ summary: 'Memverifikasi & menghitung diskon kode promo (Tenant Checkout)' })
  validateCoupon(
    @Query('code') code: string,
    @Query('amount') amount: number,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.promoService.validateCoupon(code, Number(amount) || 0, tenantId);
  }

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar kode promo aktif' })
  getActiveCoupons() {
    return this.promoService.getActiveCoupons();
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan seluruh kode promo termasuk yang nonaktif (SuperAdmin)' })
  getAllCoupons() {
    return this.promoService.getAllCoupons();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan kode promo baru (SuperAdmin)' })
  createCoupon(@Body() dto: any) {
    return this.promoService.createCoupon(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengubah kode promo (SuperAdmin)' })
  updateCoupon(@Param('id') id: string, @Body() dto: any) {
    return this.promoService.updateCoupon(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menghapus kode promo (SuperAdmin)' })
  deleteCoupon(@Param('id') id: string) {
    return this.promoService.deleteCoupon(id);
  }
}
