import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../core/database/database.module';
import { AuthModule } from '../../core/auth/auth.module';
import { BusinessCategoryController } from './business-category.controller';
import { BusinessCategoryService } from './business-category.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [BusinessCategoryController],
  providers: [BusinessCategoryService],
  exports: [BusinessCategoryService],
})
export class BusinessCategoryModule {}
