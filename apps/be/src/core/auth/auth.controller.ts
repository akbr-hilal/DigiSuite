import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterOwnerDto } from './dto/register-owner.dto';
import { LoginDto } from './dto/login.dto';
import { SetupTenantDto } from './dto/setup-tenant.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@ApiTags('Authentication & Tenant Onboarding (IAM)')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register-owner')
  @ApiOperation({ summary: 'Langkah 1: Registrasi Akun Owner Baru (Tradisional)' })
  @ApiResponse({ status: 201, description: 'Registrasi Owner berhasil.' })
  registerOwner(@Body() dto: RegisterOwnerDto) {
    return this.authService.registerOwner(dto);
  }

  @Post('google')
  @ApiOperation({ summary: 'Registrasi / Login via Google OAuth 2.0' })
  googleAuth(@Body() body: { token: string; email?: string; name?: string }) {
    return this.authService.googleAuth(
      body.token,
      body.email || 'google.user@digitalink.id',
      body.name || 'Google Owner'
    );
  }

  @Post('login')
  @ApiOperation({ summary: 'Login Pengguna (Mengecek status mustChangePassword untuk staf baru)' })
  login(@Body() dto: LoginDto, @Req() req: any) {
    const ip = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    return this.authService.login(dto, ip);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @Post('change-password')
  @ApiOperation({ summary: 'Wajib Ganti Kata Sandi (Untuk Login Pertama Kali Staf Baru)' })
  changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    const userId = req.user.id || req.user.sub;
    return this.authService.changePassword(userId, dto);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Logout Pengguna & Pencabutan Sesi Refresh Token' })
  logout(@Body() body: { refreshToken?: string }) {
    return this.authService.logout(body.refreshToken || '');
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Memperbarui Access Token menggunakan Refresh Token' })
  refreshSession(@Body() body: { refreshToken: string }) {
    return this.authService.refreshSession(body.refreshToken);
  }

  @Post('setup-tenant')
  @ApiOperation({ summary: 'Langkah 2: Pengisian Form Profil Perusahaan Tenant' })
  setupTenant(@Req() req: any, @Body() dto: SetupTenantDto) {
    const userId = req.user?.id || req.user?.sub || dto.ownerId;
    return this.authService.setupTenant(userId, dto);
  }

  @Post('verify-email')
  @ApiOperation({ summary: 'Verifikasi Email Akun Owner via Token / Kode 6-Digit' })
  @ApiResponse({ status: 200, description: 'Email berhasil diverifikasi.' })
  verifyEmail(@Body() body: { token?: string; code?: string; email?: string }) {
    const tokenOrCode = body.token || body.code || '';
    return this.authService.verifyEmail(tokenOrCode, body.email);
  }

  @Post('resend-verification')
  @ApiOperation({ summary: 'Kirim Ulang Kode / Tautan Verifikasi Email' })
  @ApiResponse({ status: 200, description: 'Email verifikasi baru berhasil dikirim.' })
  resendVerification(@Body() body: { email: string }) {
    return this.authService.resendVerificationEmail(body.email);
  }
}
