import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsNumber, IsBoolean, Min, IsArray } from 'class-validator';

export class CreatePosProductDto {
  @ApiProperty({ description: 'SKU unik produk', example: 'SKU-KPG-001' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiProperty({ description: 'Nama produk POS', example: 'Kopi Susu Gula Aren' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'ID Cabang/Outlet (Kosongkan jika berlaku untuk semua cabang)' })
  @IsString()
  @IsOptional()
  outletId?: string;

  @ApiPropertyOptional({ description: 'ID Cabang/Outlet awal untuk penempatan stok' })
  @IsString()
  @IsOptional()
  initialOutletId?: string;

  @ApiPropertyOptional({ description: 'ID Kategori Produk' })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Deskripsi produk' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Harga jual POS (Rp)', example: 18000 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiPropertyOptional({ description: 'Harga pokok penjualan / modal (Rp)', example: 8000 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  costPrice?: number;

  @ApiPropertyOptional({ description: 'Jumlah stok awal', example: 100 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({ description: 'Jumlah stok awal penempatan', example: 100 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  initialStock?: number;

  @ApiPropertyOptional({ description: 'Batas stok minimum peringatan menipis', example: 5 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  minStock?: number;

  @ApiPropertyOptional({ description: 'Status aktif produk', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Satuan unit produk', example: 'Cup' })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiPropertyOptional({ description: 'URL Foto Produk' })
  @IsString()
  @IsOptional()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'Daftar ID Grup Modifier yang berlaku untuk produk ini', example: ['uuid-1', 'uuid-2'] })
  @IsArray()
  @IsOptional()
  modifierGroupIds?: string[];

  @ApiPropertyOptional({ description: 'Lokasi rak penyimpanan di gudang/toko (misal: Rak A-01)' })
  @IsString()
  @IsOptional()
  shelfLocation?: string;
}

export class UpdatePosProductDto {
  @ApiPropertyOptional({ description: 'Nama produk POS' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'ID Kategori Produk' })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Harga jual POS (Rp)' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ description: 'Harga modal (Rp)' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  costPrice?: number;

  @ApiPropertyOptional({ description: 'Jumlah stok' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({ description: 'Batas stok minimum peringatan menipis' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  minStock?: number;

  @ApiPropertyOptional({ description: 'Satuan unit produk' })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiPropertyOptional({ description: 'URL Foto Produk' })
  @IsString()
  @IsOptional()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'Status aktif produk', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'ID Cabang/Outlet' })
  @IsString()
  @IsOptional()
  outletId?: string;

  @ApiPropertyOptional({ description: 'Daftar ID Grup Modifier yang berlaku untuk produk ini', example: ['uuid-1', 'uuid-2'] })
  @IsArray()
  @IsOptional()
  modifierGroupIds?: string[];

  @ApiPropertyOptional({ description: 'Lokasi rak penyimpanan di gudang/toko (misal: Rak A-01)' })
  @IsString()
  @IsOptional()
  shelfLocation?: string;
}
