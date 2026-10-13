import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { ModuleEntitlementGuard } from './core/auth/guards/module-entitlement.guard';
import { MaintenanceGuard } from './core/security/guards/maintenance.guard';
import { OwaspInspectorInterceptor } from './core/security/owasp-inspector.interceptor';
import { SystemErrorFilter } from './core/common/filters/system-error.filter';

// Core Subsystems
import { DatabaseModule } from './core/database/database.module';
import { RedisModule } from './core/redis/redis.module';
import { AuthModule } from './core/auth/auth.module';
import { SubscriptionModule } from './core/subscription/subscription.module';
import { MailModule } from './core/mail/mail.module';

// Product & Platform Modules
import { DigiPosModule } from './modules/digipos/digipos.module';
import { DigiStockModule } from './modules/digistock/digistock.module';
import { CashDigiModule } from './modules/cashdigi/cashdigi.module';
import { SuperAdminModule } from './modules/superadmin/superadmin.module';
import { TeamModule } from './modules/team/team.module';
import { RoleModule } from './modules/role/role.module';
import { ProfileModule } from './modules/profile/profile.module';
import { SecurityMonitoringModule } from './modules/security-monitoring/security-monitoring.module';
import { BusinessCategoryModule } from './modules/business-category/business-category.module';
import { SubscriptionPlanModule } from './modules/subscription-plan/subscription-plan.module';
import { SubscriptionModule as TenantSubscriptionModule } from './modules/subscription/subscription.module';
import { PromoCouponModule } from './modules/promo-coupon/promo-coupon.module';
import { ModuleCatalogModule } from './modules/module-catalog/module-catalog.module';
import { SupportTicketModule } from './modules/support-ticket/support-ticket.module';
import { NotificationTemplateModule } from './modules/notification-template/notification-template.module';
import { OutletModule } from './modules/outlet/outlet.module';
import { AppService } from './app.service';
import { AppController } from './app.controller';

@Module({
  imports: [
    // Configuration & Event Interoperability
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'test'
          ? ['.env.test']
          : ['.env.local', '.env'],
      expandVariables: true,
    }),
    EventEmitterModule.forRoot({ wildcard: true }),

    // Core Subsystem Modules
    DatabaseModule,
    RedisModule,
    AuthModule,
    SubscriptionModule,
    MailModule,

    // Product Modules
    DigiPosModule,
    DigiStockModule,
    CashDigiModule,

    // Management, Security & Platform Modules
    SuperAdminModule,
    TeamModule,
    RoleModule,
    ProfileModule,
    SecurityMonitoringModule,
    BusinessCategoryModule,
    SubscriptionPlanModule,
    TenantSubscriptionModule,
    PromoCouponModule,
    ModuleCatalogModule,
    SupportTicketModule,
    NotificationTemplateModule,
    OutletModule,
  ],
  controllers: [AppController],
  providers: [
    // Global System & Business Exception Filter
    {
      provide: APP_FILTER,
      useClass: SystemErrorFilter,
    },
    // Global Module Entitlement Guard (Dual-Layer Security)
    {
      provide: APP_GUARD,
      useClass: ModuleEntitlementGuard,
    },
    // Global Multi-Tier Maintenance Guard (Enforces Hard & Graceful Lockdown with SuperAdmin & Webhook bypasses)
    {
      provide: APP_GUARD,
      useClass: MaintenanceGuard,
    },
    // Global OWASP Threat Inspector (SQLi & XSS Prevention)
    {
      provide: APP_INTERCEPTOR,
      useClass: OwaspInspectorInterceptor,
    },
    AppService,
  ],
})
export class AppModule { }
