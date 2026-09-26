import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../../core/auth/auth.module';
import { DigiStockMovement } from '../../core/database/entities/tenant/digistock-movement.entity';
import { PosProduct } from '../../core/database/entities/tenant/pos-product.entity';
import { PosCategory } from '../../core/database/entities/tenant/pos-category.entity';
import { OutletStock } from '../../core/database/entities/tenant/outlet-stock.entity';
import { DigiStockTransfer } from '../../core/database/entities/tenant/digistock-transfer.entity';
import { DigiStockTransferItem } from '../../core/database/entities/tenant/digistock-transfer-item.entity';
import { DigiStockSupplier } from '../../core/database/entities/tenant/digistock-supplier.entity';
import { DigiStockPurchaseOrder } from '../../core/database/entities/tenant/digistock-purchase-order.entity';
import { DigiStockPurchaseOrderItem } from '../../core/database/entities/tenant/digistock-purchase-order-item.entity';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { DigiStockService } from './digistock.service';
import { DigiStockController } from './digistock.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DigiStockMovement,
      PosProduct,
      PosCategory,
      OutletStock,
      DigiStockTransfer,
      DigiStockTransferItem,
      DigiStockSupplier,
      DigiStockPurchaseOrder,
      DigiStockPurchaseOrderItem,
      Outlet,
    ]),
    AuthModule,
  ],
  controllers: [DigiStockController],
  providers: [DigiStockService],
  exports: [DigiStockService, TypeOrmModule],
})
export class DigiStockModule {}
