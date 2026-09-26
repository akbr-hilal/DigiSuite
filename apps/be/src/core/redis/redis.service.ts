import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as net from 'net';

@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger('RedisCacheModule');
  private isConnected = false;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    await this.checkRedisConnection();
  }

  async checkRedisConnection(): Promise<boolean> {
    const host = this.configService.get<string>('REDIS_HOST', 'localhost');
    const port = this.configService.get<number>('REDIS_PORT', 6379);

    return new Promise((resolve) => {
      const socket = net.createConnection({ host, port, timeout: 2000 });

      socket.on('connect', () => {
        this.isConnected = true;
        this.logger.log(
          `✅ [Redis Cache Server] Terhubung dengan SUKSES di ${host}:${port}!`
        );
        socket.end();
        resolve(true);
      });

      socket.on('error', (err) => {
        this.isConnected = false;
        this.logger.warn(
          `⚠️ [Redis Cache Server] GAGAL terhubung di ${host}:${port}. Menggunakan fallback cache memory.`
        );
        socket.destroy();
        resolve(false);
      });

      socket.on('timeout', () => {
        this.isConnected = false;
        this.logger.warn(
          `⚠️ [Redis Cache Server] Timeout saat menghubungi ${host}:${port}.`
        );
        socket.destroy();
        resolve(false);
      });
    });
  }

  getIsConnected() {
    return this.isConnected;
  }
}
