import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../core/database/database.module';
import { AuthModule } from '../../core/auth/auth.module';
import { PromoCouponController } from './promo-coupon.controller';
import { PromoCouponService } from './promo-coupon.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [PromoCouponController],
  providers: [PromoCouponService],
  exports: [PromoCouponService],
})
export class PromoCouponModule {}
