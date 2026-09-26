import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SubscriptionService } from './subscription.service';

@ApiTags('Subscriptions')
@Controller('subscriptions')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar modul aktif dan yang tersedia untuk tenant' })
  @ApiResponse({ status: 200, description: 'Daftar subskripsi modul berhasil diambil' })
  getSubscriptions() {
    return this.subscriptionService.getActiveSubscriptions();
  }

  @Post('subscribe')
  @ApiOperation({ summary: 'Mengaktifkan subskripsi modul baru (Owner/Admin Only)' })
  @ApiResponse({ status: 201, description: 'Modul berhasil disubscribe' })
  subscribeModule(@Body() body: { moduleCode: string }) {
    return this.subscriptionService.subscribeModule(body.moduleCode);
  }

  @Post('unsubscribe')
  @ApiOperation({ summary: 'Membatalkan subskripsi modul (Owner/Admin Only)' })
  @ApiResponse({ status: 200, description: 'Modul berhasil dibatalkan' })
  unsubscribeModule(@Body() body: { moduleCode: string }) {
    return this.subscriptionService.unsubscribeModule(body.moduleCode);
  }
}
