import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../../core/auth/auth.module';
import { SecurityThreatLog } from '../../core/database/entities/iam/security-threat-log.entity';
import { ModuleRegistry } from '../../core/database/entities/module/module-registry.entity';
import { SecurityMonitoringController } from './security-monitoring.controller';
import { SecurityMonitoringService } from './security-monitoring.service';

@Global()
@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([SecurityThreatLog, ModuleRegistry]),
  ],
  controllers: [SecurityMonitoringController],
  providers: [SecurityMonitoringService],
  exports: [SecurityMonitoringService, TypeOrmModule],
})
export class SecurityMonitoringModule {}
