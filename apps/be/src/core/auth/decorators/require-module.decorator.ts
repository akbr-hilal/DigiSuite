import { SetMetadata } from '@nestjs/common';
import { ModuleCode } from '../../database/entities/tenant/tenant-subscription.entity';

export const MODULE_KEY = 'required_module';
export const RequireModule = (moduleCode: string | ModuleCode) => SetMetadata(MODULE_KEY, moduleCode);
