import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { SubscriptionPlan } from '../../core/database/entities/tenant/subscription-plan.entity';
import { AuthModule } from '../../core/auth/auth.module';
import { OutletService } from './outlet.service';
import { OutletController } from './outlet.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Outlet, SubscriptionPlan]),
    AuthModule,
  ],
  controllers: [OutletController],
  providers: [OutletService],
  exports: [OutletService, TypeOrmModule],
})
export class OutletModule {}
