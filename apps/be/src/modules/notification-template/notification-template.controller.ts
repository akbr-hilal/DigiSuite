import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationTemplateService } from './notification-template.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';

@ApiTags('Notification & WhatsApp Message Templates Management')
@Controller('notification-templates')
export class NotificationTemplateController {
  constructor(private readonly tplService: NotificationTemplateService) {}

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar templat notifikasi aktif' })
  getActiveTemplates() {
    return this.tplService.getActiveTemplates();
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan seluruh templat notifikasi termasuk inactive (SuperAdmin)' })
  getAllTemplates() {
    return this.tplService.getAllTemplates();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan templat notifikasi baru (SuperAdmin)' })
  createTemplate(@Body() dto: any) {
    return this.tplService.createTemplate(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengubah templat notifikasi (SuperAdmin)' })
  updateTemplate(@Param('id') id: string, @Body() dto: any) {
    return this.tplService.updateTemplate(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menghapus templat notifikasi (SuperAdmin)' })
  deleteTemplate(@Param('id') id: string) {
    return this.tplService.deleteTemplate(id);
  }
}
