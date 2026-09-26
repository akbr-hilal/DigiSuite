import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../core/database/database.module';
import { AuthModule } from '../../core/auth/auth.module';
import { SuperAdminController } from './superadmin.controller';
import { SuperAdminService } from './superadmin.service';
import { VaultService } from '../../core/security/vault.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [SuperAdminController],
  providers: [SuperAdminService, VaultService],
  exports: [SuperAdminService],
})
export class SuperAdminModule {}
