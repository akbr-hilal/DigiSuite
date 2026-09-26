import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BusinessCategoryService } from './business-category.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { Roles } from '../../core/auth/decorators/roles.decorator';

@ApiTags('Business Categories Management')
@Controller('business-categories')
export class BusinessCategoryController {
  constructor(private readonly categoryService: BusinessCategoryService) {}

  @Get()
  @ApiOperation({ summary: 'Mendapatkan daftar kategori sektor bisnis aktif (Public/Tenant Select Dropdown)' })
  getActiveCategories() {
    return this.categoryService.getActiveCategories();
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mendapatkan seluruh kategori sektor bisnis termasuk yang nonaktif (SuperAdmin)' })
  getAllCategories() {
    return this.categoryService.getAllCategories();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menambahkan kategori sektor bisnis baru (SuperAdmin)' })
  createCategory(@Body() dto: { name: string; code?: string; description?: string; isActive?: boolean }) {
    return this.categoryService.createCategory(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mengubah kategori sektor bisnis (SuperAdmin)' })
  updateCategory(
    @Param('id') id: string,
    @Body() dto: { name?: string; code?: string; description?: string; isActive?: boolean }
  ) {
    return this.categoryService.updateCategory(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Menghapus kategori sektor bisnis (SuperAdmin)' })
  deleteCategory(@Param('id') id: string) {
    return this.categoryService.deleteCategory(id);
  }
}
