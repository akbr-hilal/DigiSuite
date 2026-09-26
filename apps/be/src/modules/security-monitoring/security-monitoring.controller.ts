import { Controller, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SecurityMonitoringService } from './security-monitoring.service';
import { Roles } from '../../core/auth/decorators/roles.decorator';
import { RolesGuard } from '../../core/auth/guards/roles.guard';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';

@ApiTags('Internal Cyber Security & Vulnerability Monitoring')
@ApiBearerAuth()
@Controller('security-monitoring')
export class SecurityMonitoringController {
  constructor(private readonly securityMonitoringService: SecurityMonitoringService) {}

  @Get('summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiOperation({ summary: 'Mendapatkan ringkasan status keamanan siber, ancaman terdeteksi, & audit kerentanan modul' })
  getThreatSummary() {
    return this.securityMonitoringService.getThreatSummary();
  }

  @Patch('resolve/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPERADMIN')
  @ApiOperation({ summary: 'Menandai log error / ancaman sebagai RESOLVED atau UNRESOLVED' })
  toggleLogResolution(@Param('id') id: string) {
    return this.securityMonitoringService.toggleLogResolution(id);
  }
}
