import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, Min, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PosOrderItemDto {
  @ApiPropertyOptional({ description: 'ID Produk POS' })
  @IsString()
  @IsOptional()
  productId?: string;

  @ApiProperty({ description: 'Nama produk', example: 'Kopi Susu Gula Aren' })
  @IsString()
  @IsNotEmpty()
  productName: string;

  @ApiPropertyOptional({ description: 'SKU produk' })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiProperty({ description: 'Harga satuan jual (Rp)', example: 18000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price: number;

  @ApiPropertyOptional({ description: 'Harga modal (Rp)', example: 8000 })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(0)
  costPrice?: number;

  @ApiProperty({ description: 'Jumlah item dibeli', example: 2 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ description: 'Daftar modifier yang dipilih' })
  @IsArray()
  @IsOptional()
  selectedModifiers?: Array<{
    groupId?: string;
    groupName: string;
    optionId?: string;
    name: string;
    priceDelta: number;
  }>;

  @ApiPropertyOptional({ description: 'Catatan kustomisasi pesanan item', example: 'Jangan terlalu manis' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class CreatePosOrderDto {
  @ApiProperty({ description: 'ID Cabang/Outlet aktif', example: 'otl-01' })
  @IsString()
  @IsNotEmpty()
  outletId: string;

  @ApiPropertyOptional({ description: 'ID Shift Log Kasir aktif' })
  @IsString()
  @IsOptional()
  shiftId?: string;

  @ApiPropertyOptional({ description: 'ID Pelanggan (jika terdaftar)' })
  @IsString()
  @IsOptional()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Nama pelanggan (opsional)', example: 'Budi' })
  @IsString()
  @IsOptional()
  customerName?: string;

  @ApiPropertyOptional({ description: 'ID Meja Restoran (F&B Dine-in)' })
  @IsString()
  @IsOptional()
  tableId?: string;

  @ApiPropertyOptional({ description: 'Nomor/Label Meja Restoran (F&B Dine-in)', example: 'Meja 01' })
  @IsString()
  @IsOptional()
  tableName?: string;

  @ApiPropertyOptional({ description: 'Tipe Pesanan F&B', example: 'DINE_IN', enum: ['DINE_IN', 'TAKEAWAY', 'DELIVERY'] })
  @IsString()
  @IsOptional()
  orderType?: string;

  @ApiPropertyOptional({ description: 'Tanggal jatuh tempo kasbon (Format YYYY-MM-DD)', example: '2026-08-25' })
  @IsString()
  @IsOptional()
  dueDate?: string;

  @ApiPropertyOptional({ description: 'Nominal DP / Uang muka kasbon (Rp)', example: 10000 })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(0)
  dpAmount?: number;

  @ApiPropertyOptional({ description: 'Nominal diskon (Rp)', example: 0 })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(0)
  discountAmount?: number;

  @ApiPropertyOptional({ description: 'Nominal biaya layanan / service charge (Rp)', example: 0 })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(0)
  serviceChargeAmount?: number;

  @ApiPropertyOptional({ description: 'Nominal pajak PPN (Rp)', example: 0 })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(0)
  taxAmount?: number;

  @ApiProperty({ description: 'Uang fisik diterima dari pembeli (Rp)', example: 50000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cashAmount: number;

  @ApiProperty({ description: 'Metode Pembayaran', example: 'CASH', enum: ['CASH', 'QRIS', 'TRANSFER', 'DEBT', 'SPLIT'] })
  @IsString()
  @IsNotEmpty()
  paymentMethod: string;

  @ApiPropertyOptional({ description: 'Rincian multi-metode bayar jika metode bayar SPLIT' })
  @IsArray()
  @IsOptional()
  splitPayments?: Array<{ method: string; amount: number; referenceNumber?: string }>;

  @ApiPropertyOptional({ description: 'Catatan transaksi' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ description: 'Daftar item belanjaan kasir', type: [PosOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PosOrderItemDto)
  items: PosOrderItemDto[];
}
