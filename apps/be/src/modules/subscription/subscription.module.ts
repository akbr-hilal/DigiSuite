import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Subscription } from '../../core/database/entities/tenant/subscription.entity';
import { SubscriptionInvoice } from '../../core/database/entities/tenant/subscription-invoice.entity';
import { SubscriptionPlan } from '../../core/database/entities/tenant/subscription-plan.entity';
import { Tenant } from '../../core/database/entities/tenant/tenant.entity';
import { TenantSubscription } from '../../core/database/entities/tenant/tenant-subscription.entity';
import { ModuleRegistry } from '../../core/database/entities/module/module-registry.entity';
import { AuditLog } from '../../core/database/entities/iam/audit-log.entity';
import { AuthModule } from '../../core/auth/auth.module';
import { PromoCouponModule } from '../promo-coupon/promo-coupon.module';
import { SubscriptionService } from './subscription.service';
import { WeselAjaService } from './weselaja.service';
import { SubscriptionController } from './subscription.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Subscription,
      SubscriptionInvoice,
      SubscriptionPlan,
      Tenant,
      TenantSubscription,
      ModuleRegistry,
      AuditLog,
    ]),
    ConfigModule,
    AuthModule,
    PromoCouponModule,
  ],
  controllers: [SubscriptionController],
  providers: [SubscriptionService, WeselAjaService],
  exports: [SubscriptionService, WeselAjaService],
})
export class SubscriptionModule {}
