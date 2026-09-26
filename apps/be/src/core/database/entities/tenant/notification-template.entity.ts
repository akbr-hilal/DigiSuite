import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'notification_templates', schema: 'tenant' })
export class NotificationTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  title: string;

  @Column({ default: 'WHATSAPP' }) // 'WHATSAPP' | 'EMAIL' | 'ALL'
  channel: string;

  @Column({ nullable: true })
  subject?: string;

  @Column('text')
  bodyTemplate: string;

  @Column('simple-array', { nullable: true })
  variables?: string[];

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
