import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SubscriptionPlanService } from './subscription-plan.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';

@ApiTags('Subscription Plans & Tier Management')
@Controller('subscription-plans')
export class SubscriptionPlanController {
  constructor(private readonly planService: SubscriptionPlanService) {}

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar paket subskripsi aktif (Tenant DigitaSuite Store)' })
  getActivePlans() {
    return this.planService.getActivePlans();
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan seluruh paket subskripsi termasuk yang nonaktif (SuperAdmin)' })
  getAllPlans() {
    return this.planService.getAllPlans();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan paket subskripsi baru (SuperAdmin)' })
  createPlan(@Body() dto: any) {
    return this.planService.createPlan(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengubah paket subskripsi (SuperAdmin)' })
  updatePlan(@Param('id') id: string, @Body() dto: any) {
    return this.planService.updatePlan(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menghapus paket subskripsi (SuperAdmin)' })
  deletePlan(@Param('id') id: string) {
    return this.planService.deletePlan(id);
  }
}
