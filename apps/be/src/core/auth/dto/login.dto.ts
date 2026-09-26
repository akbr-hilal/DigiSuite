import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'budi@kopikenangan.id', description: 'Email akun' })
  @IsNotEmpty({ message: 'Email wajib diisi.' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email: string;

  @ApiProperty({ example: 'SecretPassword123!', description: 'Password akun' })
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  @IsString()
  password: string;

  @ApiProperty({ example: true, description: 'Simpan sesi login selama 30 hari', required: false })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;

  @ApiProperty({ example: 'Chrome 124 (Windows 11)', description: 'Informasi perangkat / browser user', required: false })
  @IsOptional()
  @IsString()
  deviceInfo?: string;

  @ApiProperty({ example: '0.xxx...', description: 'Token verifikasi Cloudflare Turnstile CAPTCHA', required: false })
  @IsOptional()
  @IsString()
  turnstileToken?: string;

  @ApiProperty({ example: 'TRADITIONAL', description: 'Metode otentikasi (TRADITIONAL / GOOGLE)', required: false })
  @IsOptional()
  @IsString()
  provider?: string;

  @ApiProperty({ example: 'Hilal Akbar', description: 'Nama lengkap pengguna (opsional)', required: false })
  @IsOptional()
  @IsString()
  name?: string;
}
