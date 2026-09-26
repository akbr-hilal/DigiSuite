import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { SecurityMonitoringService } from '../../modules/security-monitoring/security-monitoring.service';

@Injectable()
export class OwaspInspectorInterceptor implements NestInterceptor {
  private readonly logger = new Logger('OwaspInspector');

  // Strict SQL Injection Pattern (Requires actual SQL command combinations to prevent false positives on tokens or base64 hashes)
  private readonly sqlInjectionPattern =
    /(\b(SELECT\s+[\s\S]*?\s+FROM|INSERT\s+INTO|UPDATE\s+[\s\S]*?\s+SET|DELETE\s+FROM|DROP\s+TABLE|TRUNCATE\s+TABLE|ALTER\s+TABLE|EXEC\s+sp_|UNION\s+SELECT)\b)|(\bOR\b\s+['"]?\d+['"]?\s*=\s*['"]?\d+|\bOR\b\s+['"]?[a-z]+['"]?\s*=\s*['"]?[a-z]+)/i;

  // Targeted XSS Pattern (Specifically targets executable <script> tags or inline JS execution handlers)
  private readonly xssPattern = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>|javascript:\s*[\w\(\)]+/i;

  constructor(private readonly securityMonitoringService?: SecurityMonitoringService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const url = req.originalUrl || req.url || '';

    // 🚨 EXEMPTION: Notification templates legitimately contain HTML markup, CSS styles, and template placeholders
    if (url.includes('/notification-templates')) {
      return next.handle();
    }

    // Clone request body and exclude token fields (turnstileToken, tokens) to prevent false positives on base64/hashes
    const bodyCopy = { ...(req.body || {}) };
    if (bodyCopy.turnstileToken) delete bodyCopy.turnstileToken;
    if (bodyCopy.accessToken) delete bodyCopy.accessToken;
    if (bodyCopy.refreshToken) delete bodyCopy.refreshToken;

    const bodyStr = JSON.stringify(bodyCopy);
    const queryStr = JSON.stringify(req.query || {});
    const ip = req.ip || req.connection?.remoteAddress || '127.0.0.1';

    // 1. Check SQL Injection
    if (this.sqlInjectionPattern.test(bodyStr) || this.sqlInjectionPattern.test(queryStr)) {
      this.logger.warn(`🚨 [SQL Injection Attempt Blocked] IP: ${ip} | URL: ${url}`);
      this.securityMonitoringService?.recordThreat({
        ip,
        type: 'SQL_INJECTION',
        url,
        severity: 'CRITICAL',
        details: 'Percobaan SQL Injection terdeteksi pada muatan request.',
      });
      throw new BadRequestException('Request ditolak oleh sistem keamanan (Malicious SQL Pattern Detected).');
    }

    // 2. Check XSS Attack
    if (this.xssPattern.test(bodyStr) || this.xssPattern.test(queryStr)) {
      this.logger.warn(`🚨 [XSS Attack Attempt Blocked] IP: ${ip} | URL: ${url}`);
      this.securityMonitoringService?.recordThreat({
        ip,
        type: 'XSS_ATTACK',
        url,
        severity: 'HIGH',
        details: 'Percobaan script Cross-Site Scripting (XSS) terdeteksi.',
      });
      throw new BadRequestException('Request ditolak oleh sistem keamanan (Malicious Script Detected).');
    }

    return next.handle();
  }
}
