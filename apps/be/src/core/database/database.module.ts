import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Client } from 'pg';
import { DatabaseService } from './database.service';
import { SuperAdminSeederService } from './superadmin-seeder.service';

// Multi-Schema Entities
import { User } from './entities/iam/user.entity';
import { UserSession } from './entities/iam/user-session.entity';
import { AuditLog } from './entities/iam/audit-log.entity';
import { SecurityThreatLog } from './entities/iam/security-threat-log.entity';
import { Role } from './entities/iam/role.entity';
import { RolePermission } from './entities/iam/role-permission.entity';
import { SystemSetting } from './entities/iam/system-setting.entity';
import { Tenant } from './entities/tenant/tenant.entity';
import { TenantSubscription } from './entities/tenant/tenant-subscription.entity';
import { Subscription } from './entities/tenant/subscription.entity';
import { SubscriptionInvoice } from './entities/tenant/subscription-invoice.entity';
import { PaymentConfig } from './entities/tenant/payment-config.entity';
import { BusinessCategory } from './entities/tenant/business-category.entity';
import { SubscriptionPlan } from './entities/tenant/subscription-plan.entity';
import { PromoCoupon } from './entities/tenant/promo-coupon.entity';
import { SupportTicketCategory } from './entities/tenant/support-ticket-category.entity';
import { SupportTicket } from './entities/tenant/support-ticket.entity';
import { NotificationTemplate } from './entities/tenant/notification-template.entity';
import { ModuleRegistry } from './entities/module/module-registry.entity';
import { Outlet } from './entities/tenant/outlet.entity';
import { PosCategory } from './entities/tenant/pos-category.entity';
import { PosProduct } from './entities/tenant/pos-product.entity';
import { PosCustomer } from './entities/tenant/pos-customer.entity';
import { PosShiftLog } from './entities/tenant/pos-shift-log.entity';
import { PosOrder } from './entities/tenant/pos-order.entity';
import { PosOrderItem } from './entities/tenant/pos-order-item.entity';
import { CashDigiTransaction } from './entities/tenant/cashdigi-transaction.entity';
import { DigiStockMovement } from './entities/tenant/digistock-movement.entity';
import { OutletStock } from './entities/tenant/outlet-stock.entity';
import { DigiStockTransfer } from './entities/tenant/digistock-transfer.entity';
import { DigiStockTransferItem } from './entities/tenant/digistock-transfer-item.entity';
import { DigiStockSupplier } from './entities/tenant/digistock-supplier.entity';
import { DigiStockPurchaseOrder } from './entities/tenant/digistock-purchase-order.entity';
import { DigiStockPurchaseOrderItem } from './entities/tenant/digistock-purchase-order-item.entity';

const entities = [
  User,
  UserSession,
  AuditLog,
  SecurityThreatLog,
  Role,
  RolePermission,
  SystemSetting,
  Tenant,
  TenantSubscription,
  Subscription,
  SubscriptionInvoice,
  PaymentConfig,
  BusinessCategory,
  SubscriptionPlan,
  PromoCoupon,
  SupportTicketCategory,
  SupportTicket,
  NotificationTemplate,
  ModuleRegistry,
  Outlet,
  PosCategory,
  PosProduct,
  PosCustomer,
  PosShiftLog,
  PosOrder,
  PosOrderItem,
  CashDigiTransaction,
  DigiStockMovement,
  OutletStock,
  DigiStockTransfer,
  DigiStockTransferItem,
  DigiStockSupplier,
  DigiStockPurchaseOrder,
  DigiStockPurchaseOrderItem,
];

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');
        const nodeEnv = configService.get<string>('NODE_ENV', 'development');
        const dbSsl = configService.get<string>('DB_SSL', 'false') === 'true';
        const ssl = dbSsl ? { rejectUnauthorized: false } : false;

        const host = configService.get<string>('DB_HOST', 'localhost');
        const port = configService.get<number>('DB_PORT', 5433);
        const username = configService.get<string>('DB_USERNAME', 'digisuite_user');
        const password = configService.get<string>('DB_PASSWORD', 'digisuite_secret');
        const database = configService.get<string>('DB_NAME', 'digisuite_db');

        // Execute raw PostgreSQL schema creation BEFORE TypeORM attempts sync
        try {
          const clientConfig: any = databaseUrl
            ? {
                connectionString: databaseUrl,
                ssl,
              }
            : {
                host,
                port,
                user: username,
                password,
                database,
                ssl,
              };

          const client = new Client(clientConfig);
          await client.connect();
          await client.query(`CREATE SCHEMA IF NOT EXISTS iam;`);
          await client.query(`CREATE SCHEMA IF NOT EXISTS tenant;`);
          await client.query(`CREATE SCHEMA IF NOT EXISTS module;`);
          await client.end();
        } catch (err: any) {
          // Schema creation fallback if DB is still starting up or schemas already exist
        }

        const baseConnectionConfig: any = databaseUrl
          ? {
              type: 'postgres',
              url: databaseUrl,
            }
          : {
              type: 'postgres',
              host,
              port,
              username,
              password,
              database,
            };

        return {
          ...baseConnectionConfig,
          ssl,
          entities,
          synchronize: configService.get<string>('DB_SYNCHRONIZE', 'true') === 'true', // Auto sync multi-schema tables (configurable via DB_SYNCHRONIZE)
          autoLoadEntities: true,
          logging: false,
        };
      },
    }),
    TypeOrmModule.forFeature(entities),
  ],
  providers: [DatabaseService, SuperAdminSeederService],
  exports: [TypeOrmModule, DatabaseService, SuperAdminSeederService],
})
export class DatabaseModule {}
