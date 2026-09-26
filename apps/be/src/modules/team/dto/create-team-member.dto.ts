import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEmail, IsArray, IsOptional } from 'class-validator';
import { UserRole } from '../../../core/database/entities/iam/user.entity';

export class CreateTeamMemberDto {
  @ApiProperty({ description: 'Nama lengkap anggota tim / staf', example: 'Ahmad Kasir' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Email unik login staf', example: 'ahmad@kopikenangan.id' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ description: 'Nomor WhatsApp staf', example: '08123456789' })
  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({ description: 'Peran RBAC staf', example: 'KASIR', enum: ['ADMIN', 'KASIR', 'GUDANG', 'FINANCE'] })
  @IsString()
  @IsNotEmpty()
  role: UserRole;

  @ApiPropertyOptional({ description: 'ID Cabang Penugasan Utama (Primary Outlet)', example: '854c71fe-769c-408c-82b7-c2df5fa271ba' })
  @IsString()
  @IsOptional()
  primaryOutletId?: string;

  @ApiPropertyOptional({ description: 'Daftar ID Cabang yang diizinkan untuk diakses', example: ['854c71fe-769c-408c-82b7-c2df5fa271ba'] })
  @IsArray()
  @IsOptional()
  assignedOutletIds?: string[];

  @ApiPropertyOptional({ description: 'Daftar kode modul yang diizinkan untuk diakses staf', example: ['DIGIPOS'] })
  @IsArray()
  @IsOptional()
  assignedModules?: string[];
}
