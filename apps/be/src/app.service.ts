import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getRoot() {
    return {
      name: 'DIGITASUITE API',
      version: '1.0',
      description:
        'Platform Bisnis Moduler Terpadu powered by PT. DigitaLink Global Integration Innovation',
      status: 'running',
      environment: process.env.NODE_ENV ?? 'development',
      docs: process.env.NODE_ENV !== 'production' ? '/docs' : null,
    };
  }

  getHealth() {
    return {
      status: 'ok',
      uptime: Math.round(process.uptime() * 100) / 100,
      timestamp: new Date().toISOString(),
      memory: {
        heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)} MB`,
      },
      services: {
        api: 'running',
        // Database akan dicek secara runtime via TypeORM health indicator (future)
      },
    };
  }
}
