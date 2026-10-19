import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { SubscriptionPlan } from '../../core/database/entities/tenant/subscription-plan.entity';
import { Subscription } from '../../core/database/entities/tenant/subscription.entity';
import { PosOrder } from '../../core/database/entities/tenant/pos-order.entity';
import { PosShiftLog } from '../../core/database/entities/tenant/pos-shift-log.entity';
import { OutletStock } from '../../core/database/entities/tenant/outlet-stock.entity';
import { DigiStockMovement } from '../../core/database/entities/tenant/digistock-movement.entity';
import { User } from '../../core/database/entities/iam/user.entity';
import { AuthModule } from '../../core/auth/auth.module';
import { OutletService } from './outlet.service';
import { OutletController } from './outlet.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Outlet,
      SubscriptionPlan,
      Subscription,
      PosOrder,
      PosShiftLog,
      OutletStock,
      DigiStockMovement,
      User,
    ]),
    AuthModule,
  ],
  controllers: [OutletController],
  providers: [OutletService],
  exports: [OutletService, TypeOrmModule],
})
export class OutletModule {}
