import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, Min, IsOptional } from 'class-validator';

export class OpenPosShiftDto {
  @ApiProperty({ description: 'ID Cabang/Outlet aktif', example: 'otl-01' })
  @IsString()
  @IsNotEmpty()
  outletId: string;

  @ApiProperty({ description: 'Modal uang kas awal di laci (Rp)', example: 500000 })
  @IsNumber()
  @Min(0)
  startingCash: number;

  @ApiPropertyOptional({ description: 'Catatan pembukaan shift' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class ClosePosShiftDto {
  @ApiProperty({ description: 'Jumlah kas fisik aktual di laci saat tutup shift (Rp)', example: 1250000 })
  @IsNumber()
  @Min(0)
  actualCash: number;

  @ApiPropertyOptional({ description: 'Catatan penutupan shift' })
  @IsString()
  @IsOptional()
  notes?: string;
}
