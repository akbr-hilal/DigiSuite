import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseModule } from '../database/database.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TurnstileService } from '../security/turnstile.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { ModuleEntitlementGuard } from './guards/module-entitlement.guard';

@Module({
  imports: [
    DatabaseModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'super_secret_digisuite_jwt_key_2026'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRATION', '7d'),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    TurnstileService,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
    ModuleEntitlementGuard,
  ],
  exports: [
    AuthService,
    TurnstileService,
    JwtModule,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
    ModuleEntitlementGuard,
  ],
})
export class AuthModule {}
