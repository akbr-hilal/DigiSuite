import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from '../../core/database/entities/iam/role.entity';
import { RolePermission } from '../../core/database/entities/iam/role-permission.entity';
import { AuthModule } from '../../core/auth/auth.module';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Role, RolePermission]),
    AuthModule,
  ],
  controllers: [RoleController],
  providers: [RoleService],
  exports: [RoleService],
})
export class RoleModule {}
