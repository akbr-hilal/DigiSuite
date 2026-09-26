import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEmail } from 'class-validator';

export class CreatePosCustomerDto {
  @ApiProperty({ description: 'Nama lengkap pelanggan', example: 'Budi Santoso' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Nomor WhatsApp pelanggan', example: '081298765432' })
  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @ApiPropertyOptional({ description: 'Alamat email pelanggan', example: 'budi@gmail.com' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Alamat pelanggan' })
  @IsString()
  @IsOptional()
  address?: string;
}
