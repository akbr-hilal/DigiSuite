import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import { Public } from './common/decorators/public.decorator';
import { SuperAdminService } from './modules/superadmin/superadmin.service';

@ApiTags('Health & System')
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly superAdminService: SuperAdminService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Root endpoint',
    description: 'Mengecek apakah API berjalan',
  })
  @ApiResponse({
    status: 200,
    description: 'API berjalan normal',
    schema: {
      example: {
        success: true,
        data: {
          name: 'DIGITASUITE API',
          version: '1.1.0',
          status: 'running',
        },
        timestamp: '2026-06-08T00:00:00.000Z',
      },
    },
  })
  getRoot() {
    return this.appService.getRoot();
  }

  @Public()
  @Get('health')
  @ApiOperation({
    summary: 'Health check',
    description: 'Mengecek status kesehatan service & database',
  })
  @ApiResponse({
    status: 200,
    description: 'Semua service berjalan normal',
    schema: {
      example: {
        success: true,
        data: {
          status: 'ok',
          uptime: 123.45,
          timestamp: '2026-06-08T00:00:00.000Z',
          services: {
            database: 'connected',
            api: 'running',
          },
        },
        timestamp: '2026-06-08T00:00:00.000Z',
      },
    },
  })
  getHealth() {
    return this.appService.getHealth();
  }

  @Public()
  @Get('system/maintenance')
  @ApiOperation({
    summary: 'Status Mode Pemeliharaan Sistem',
    description: 'Mendapatkan status aktif, mode (Level 1-3), dan pesan pemeliharaan platform DigitaSuite',
  })
  getMaintenanceStatus() {
    return this.superAdminService.getMaintenanceStatus();
  }
}
