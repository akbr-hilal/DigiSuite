import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreatePosCategoryDto {
  @ApiProperty({ description: 'Kode unik kategori', example: 'CAT-MINUMAN' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ description: 'Nama kategori produk POS', example: 'Minuman Kopi' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Deskripsi singkat kategori', example: 'Aneka varian olahan kopi' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Icon Lucide / FontAwesome', example: 'coffee' })
  @IsString()
  @IsOptional()
  icon?: string;
}

export class UpdatePosCategoryDto {
  @ApiPropertyOptional({ description: 'Nama kategori produk POS', example: 'Minuman Kopi Espresso' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Deskripsi singkat kategori' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Icon Lucide' })
  @IsString()
  @IsOptional()
  icon?: string;

  @ApiPropertyOptional({ description: 'Status aktif kategori', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
