import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterOwnerDto {
  @ApiProperty({ example: 'Budi Owner', description: 'Nama lengkap pemilik bisnis (Owner)' })
  @IsNotEmpty({ message: 'Nama tidak boleh kosong.' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'owner@kopikenangan.id', description: 'Alamat email aktif Owner' })
  @IsNotEmpty({ message: 'Email tidak boleh kosong.' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email: string;

  @ApiProperty({ example: 'SecretPassword123!', description: 'Password akun Minimal 6 karakter' })
  @IsNotEmpty({ message: 'Password tidak boleh kosong.' })
  @MinLength(6, { message: 'Password minimal 6 karakter.' })
  password: string;

  @ApiProperty({ example: '081234567890', description: 'Nomor WhatsApp Owner', required: false })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiProperty({ example: '0.xxx...', description: 'Token verifikasi Cloudflare Turnstile CAPTCHA', required: false })
  @IsOptional()
  @IsString()
  turnstileToken?: string;

  @ApiProperty({ example: 'TRADITIONAL', description: 'Metode otentikasi (TRADITIONAL / GOOGLE)', required: false })
  @IsOptional()
  @IsString()
  provider?: string;
}
