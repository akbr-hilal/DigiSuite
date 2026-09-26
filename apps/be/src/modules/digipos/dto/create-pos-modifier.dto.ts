import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsNumber, IsBoolean, IsArray, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ModifierOptionDto {
  @ApiPropertyOptional({ description: 'ID Opsi Modifier (jika update)' })
  @IsString()
  @IsOptional()
  id?: string;

  @ApiProperty({ description: 'Nama opsi modifier', example: 'Large (+4.000)' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Selisih penambahan/pengurangan harga (Rp)', example: 4000 })
  @Type(() => Number)
  @IsNumber()
  priceDelta: number;

  @ApiPropertyOptional({ description: 'Apakah opsi default terpilih', example: false })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;

  @ApiPropertyOptional({ description: 'Urutan pengurutan', example: 0 })
  @IsNumber()
  @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ description: 'Status aktif opsi', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class CreatePosModifierGroupDto {
  @ApiProperty({ description: 'Nama grup modifier', example: 'Ukuran Cup' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Tipe seleksi: SINGLE (Radio) atau MULTIPLE (Checkbox)', example: 'SINGLE' })
  @IsString()
  @IsOptional()
  selectionType?: 'SINGLE' | 'MULTIPLE';

  @ApiPropertyOptional({ description: 'Apakah wajib memilih', example: true })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @ApiPropertyOptional({ description: 'Jumlah minimal pilihan', example: 1 })
  @IsNumber()
  @IsOptional()
  minSelect?: number;

  @ApiPropertyOptional({ description: 'Jumlah maksimal pilihan (khusus MULTIPLE)', example: 3 })
  @IsNumber()
  @IsOptional()
  maxSelect?: number;

  @ApiPropertyOptional({ description: 'Daftar butir opsi dalam grup ini', type: [ModifierOptionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModifierOptionDto)
  @IsOptional()
  options?: ModifierOptionDto[];
}

export class UpdatePosModifierGroupDto {
  @ApiPropertyOptional({ description: 'Nama grup modifier' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Tipe seleksi: SINGLE atau MULTIPLE' })
  @IsString()
  @IsOptional()
  selectionType?: 'SINGLE' | 'MULTIPLE';

  @ApiPropertyOptional({ description: 'Apakah wajib memilih' })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @ApiPropertyOptional({ description: 'Jumlah minimal pilihan' })
  @IsNumber()
  @IsOptional()
  minSelect?: number;

  @ApiPropertyOptional({ description: 'Jumlah maksimal pilihan' })
  @IsNumber()
  @IsOptional()
  maxSelect?: number;

  @ApiPropertyOptional({ description: 'Status aktif grup' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Daftar butir opsi', type: [ModifierOptionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModifierOptionDto)
  @IsOptional()
  options?: ModifierOptionDto[];
}
