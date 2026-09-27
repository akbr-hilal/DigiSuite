import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../../core/auth/auth.module';
import { PosCategory } from '../../core/database/entities/tenant/pos-category.entity';
import { PosProduct } from '../../core/database/entities/tenant/pos-product.entity';
import { PosCustomer } from '../../core/database/entities/tenant/pos-customer.entity';
import { PosShiftLog } from '../../core/database/entities/tenant/pos-shift-log.entity';
import { PosOrder } from '../../core/database/entities/tenant/pos-order.entity';
import { PosOrderItem } from '../../core/database/entities/tenant/pos-order-item.entity';
import { User } from '../../core/database/entities/iam/user.entity';
import { Tenant } from '../../core/database/entities/tenant/tenant.entity';
import { PosPromo } from '../../core/database/entities/tenant/pos-promo.entity';
import { PosTable } from '../../core/database/entities/tenant/pos-table.entity';
import { PosDebt } from '../../core/database/entities/tenant/pos-debt.entity';
import { PosDebtPayment } from '../../core/database/entities/tenant/pos-debt-payment.entity';
import { PosModifierGroup } from '../../core/database/entities/tenant/pos-modifier-group.entity';
import { PosModifierOption } from '../../core/database/entities/tenant/pos-modifier-option.entity';
import { OutletStock } from '../../core/database/entities/tenant/outlet-stock.entity';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { CashDigiTransaction } from '../../core/database/entities/tenant/cashdigi-transaction.entity';
import { DigiPosService } from './digipos.service';
import { DigiPosController } from './digipos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PosCategory,
      PosProduct,
      PosCustomer,
      PosShiftLog,
      PosOrder,
      PosOrderItem,
      User,
      Tenant,
      PosPromo,
      PosTable,
      PosDebt,
      PosDebtPayment,
      PosModifierGroup,
      PosModifierOption,
      OutletStock,
      Outlet,
      CashDigiTransaction,
    ]),
    AuthModule,
  ],
  controllers: [DigiPosController],
  providers: [DigiPosService],
  exports: [DigiPosService, TypeOrmModule],
})
export class DigiPosModule {}
