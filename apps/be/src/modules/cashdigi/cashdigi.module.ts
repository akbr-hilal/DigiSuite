import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../../core/auth/auth.module';
import { CashDigiTransaction } from '../../core/database/entities/tenant/cashdigi-transaction.entity';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { CashDigiService } from './cashdigi.service';
import { CashDigiController } from './cashdigi.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([CashDigiTransaction, Outlet]),
    AuthModule,
  ],
  controllers: [CashDigiController],
  providers: [CashDigiService],
  exports: [CashDigiService, TypeOrmModule],
})
export class CashDigiModule {}
