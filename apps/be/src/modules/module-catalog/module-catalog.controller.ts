import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ModuleCatalogService } from './module-catalog.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';

@ApiTags('Module Catalog & Feature Flags Management')
@Controller('module-catalog')
export class ModuleCatalogController {
  constructor(private readonly catalogService: ModuleCatalogService) {}

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar modul aktif (Public / Tenant Store)' })
  getActiveModules() {
    return this.catalogService.getActiveModules();
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan seluruh modul catalog & feature flags termasuk inactive (SuperAdmin)' })
  getAllModules() {
    return this.catalogService.getAllModules();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan modul baru ke katalog (SuperAdmin)' })
  createModule(@Body() dto: any) {
    return this.catalogService.createModule(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengubah modul katalog & Feature Flags (SuperAdmin)' })
  updateModule(@Param('id') id: string, @Body() dto: any) {
    return this.catalogService.updateModule(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menghapus modul dari katalog (SuperAdmin)' })
  deleteModule(@Param('id') id: string) {
    return this.catalogService.deleteModule(id);
  }
}
