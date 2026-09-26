import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class DatabaseService implements OnModuleInit {
  private readonly logger = new Logger('PostgresDatabaseModule');

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async onModuleInit() {
    try {
      if (!this.dataSource.isInitialized) {
        await this.dataSource.initialize();
      }

      // Ensure schemas 'iam', 'tenant', and 'module' exist in PostgreSQL
      await this.dataSource.query(`CREATE SCHEMA IF NOT EXISTS iam;`);
      await this.dataSource.query(`CREATE SCHEMA IF NOT EXISTS tenant;`);
      await this.dataSource.query(`CREATE SCHEMA IF NOT EXISTS module;`);

      this.logger.log(
        `✅ [PostgreSQL Database] Terhubung dengan SUKSES ke database '${this.dataSource.options.database}' pada port ${this.dataSource.options['port']}!`
      );
      this.logger.log(
        `📌 [PostgreSQL Schemas] Schema 'iam', 'tenant', dan 'module' siap digunakan.`
      );
    } catch (error: any) {
      this.logger.error(
        `❌ [PostgreSQL Database] GAGAL inisialisasi schema! Error: ${error?.message}`
      );
    }
  }
}
