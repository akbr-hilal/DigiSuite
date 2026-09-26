import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProfileService } from './profile.service';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';

@ApiTags('User Profile & Account Settings')
@ApiBearerAuth()
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mendapatkan profil pengguna saat ini' })
  getProfile(@CurrentUser() user: any) {
    return this.profileService.getProfile(user);
  }

  @Put()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mengubah profil pengguna (Nama, Email, No HP, Password)' })
  updateProfile(@CurrentUser() user: any, @Body() dto: any) {
    return this.profileService.updateProfile(user, dto);
  }

  @Get('tenant')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mendapatkan profil tenant & slug unik usaha saat ini' })
  getTenantProfile(@CurrentUser() user: any) {
    return this.profileService.getTenantProfile(user);
  }

  @Put('tenant')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Mengubah data tenant & slug unik usaha di database' })
  updateTenantProfile(@CurrentUser() user: any, @Body() dto: any) {
    return this.profileService.updateTenantProfile(user, dto);
  }
}
