import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailService } from './mail.service';
import { NotificationTemplate } from '../database/entities/tenant/notification-template.entity';

@Global()
@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([NotificationTemplate]),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
