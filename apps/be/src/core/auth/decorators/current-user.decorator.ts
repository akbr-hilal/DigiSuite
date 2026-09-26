import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface ActiveUserData {
  userId: string;
  email: string;
  role: string;
  tenantId: string;
  activeModules: string[];
}

export const CurrentUser = createParamDecorator(
  (data: keyof ActiveUserData | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    return data ? user?.[data] : user;
  },
);
