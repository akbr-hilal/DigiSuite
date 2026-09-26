import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SecurityThreatLog } from '../../database/entities/iam/security-threat-log.entity';

@Catch()
export class SystemErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('SystemErrorFilter');

  constructor(
    @InjectRepository(SecurityThreatLog)
    private readonly threatLogRepository: Repository<SecurityThreatLog>,
  ) {}

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawMessage =
      exception instanceof HttpException
        ? exception.getResponse()
        : (exception as any)?.message || 'Internal server error';

    const errorMessage =
      typeof rawMessage === 'object' && (rawMessage as any)?.message
        ? Array.isArray((rawMessage as any).message)
          ? (rawMessage as any).message.join(', ')
          : (rawMessage as any).message
        : String(rawMessage || 'Terjadi kesalahan pada sistem.');

    // Classify Error Category & Severity
    let category: 'TECHNICAL' | 'BUSINESS' | 'SECURITY' = 'BUSINESS';
    let severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM';
    let threatType: any = 'UNAUTHORIZED_ACCESS';

    if (status >= 500) {
      category = 'TECHNICAL';
      severity = 'CRITICAL';
      threatType = 'RATE_LIMIT_DDOS';
    } else if (status === 401 || status === 403) {
      category = 'SECURITY';
      severity = 'HIGH';
      threatType = 'UNAUTHORIZED_ACCESS';
    } else {
      category = 'BUSINESS';
      severity = status >= 400 ? 'MEDIUM' : 'LOW';
      threatType = 'UNAUTHORIZED_ACCESS';
    }

    const ipAddress =
      (request.headers['x-forwarded-for'] as string) ||
      request.ip ||
      request.socket.remoteAddress ||
      '127.0.0.1';

    const userObj = (request as any).user;
    const tenantId = userObj?.tenantId || (request.body as any)?.tenantId || undefined;
    const userIdentifier = userObj?.email || userObj?.id || 'Guest/Public User';

    // Log silently into PostgreSQL Database asynchronously
    try {
      await this.threatLogRepository.save({
        ipAddress: String(ipAddress).slice(0, 64),
        threatType,
        targetUrl: request.originalUrl || request.url,
        severity,
        category,
        tenantId,
        isResolved: false,
        details: `[HTTP ${status}] ${errorMessage} | User: ${userIdentifier}`,
        actionTaken: status >= 500 ? 'SYSTEM_ALERT_LOGGED' : 'BUSINESS_ERROR_LOGGED',
      });
    } catch (dbErr: any) {
      this.logger.warn(`⚠️ [Error Logging Failed] Gagal menyimpan log error ke DB: ${dbErr?.message}`);
    }

    // Log to console for dev debugging
    if (status >= 500) {
      this.logger.error(`❌ [System Error 500] ${request.method} ${request.url} - ${errorMessage}`);
    } else {
      this.logger.log(`📌 [Application ${category} Log] ${request.method} ${request.url} (${status}) - ${errorMessage}`);
    }

    // Return clean standard JSON response to client
    if (typeof response.status === 'function') {
      response.status(status).json({
        statusCode: status,
        message: errorMessage,
        error: exception instanceof HttpException ? exception.name : 'Internal Server Error',
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }
  }
}
