import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SetupTenantDto {
  @ApiProperty({ example: 'Kopi Kenangan Sejahtera', description: 'Nama resmi Perusahaan / Toko Tenant' })
  @IsNotEmpty({ message: 'Nama Tenant tidak boleh kosong.' })
  @IsString()
  tenantName: string;

  @ApiProperty({ example: 'kopi-kenangan-sejahtera', description: 'Slug unik tenant (URL friendly)', required: false })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiProperty({ example: 'KKSA', description: 'Kode Singkat Tenant (3-4 huruf kapital)', required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: 'Retail', description: 'Tipe / sektor bisnis usaha', required: false })
  @IsOptional()
  @IsString()
  businessType?: string;

  @ApiProperty({ example: 'F&B (Coffeeshop)', description: 'Kategori sektor bisnis usaha', required: false })
  @IsOptional()
  @IsString()
  businessCategory?: string;

  @ApiProperty({ example: '081234567890', description: 'Nomor WhatsApp Resmi Tenant' })
  @IsNotEmpty({ message: 'Nomor WhatsApp wajib diisi.' })
  @IsString()
  waNumber: string;

  @ApiProperty({ example: 'Kopi Kenangan Cabang 1', description: 'Nama Toko Cabang Pertama' })
  @IsNotEmpty({ message: 'Nama toko pertama wajib diisi.' })
  @IsString()
  initialStoreName: string;

  @ApiProperty({ example: 'KPN-001', description: 'Kode Cabang / Prefix Toko Pertama', required: false })
  @IsOptional()
  @IsString()
  initialStoreCode?: string;

  @ApiProperty({ example: 'Jl. Ahmad Yani No. 12', description: 'Alamat Cabang Utama Pertama', required: false })
  @IsOptional()
  @IsString()
  initialStoreAddress?: string;

  @ApiProperty({ example: 'Banjar', description: 'Kota / Kabupaten Cabang Utama Pertama', required: false })
  @IsOptional()
  @IsString()
  initialStoreCity?: string;

  @ApiProperty({ example: 'usr-owner-uuid-123', description: 'ID User Owner dari registrasi awal' })
  @IsNotEmpty({ message: 'ID Owner wajib disertakan.' })
  @IsString()
  ownerId: string;
}
