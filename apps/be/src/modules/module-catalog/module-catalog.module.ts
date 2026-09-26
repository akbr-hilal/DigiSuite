import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../core/database/database.module';
import { AuthModule } from '../../core/auth/auth.module';
import { ModuleCatalogController } from './module-catalog.controller';
import { ModuleCatalogService } from './module-catalog.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [ModuleCatalogController],
  providers: [ModuleCatalogService],
  exports: [ModuleCatalogService],
})
export class ModuleCatalogModule {}
