import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export interface SupportTicketReply {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'TENANT' | 'SUPERADMIN' | 'SUPPORT_AGENT';
  message: string;
  createdAt: string;
}

@Entity({ name: 'support_tickets', schema: 'tenant' })
export class SupportTicket {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  ticketNumber: string;

  @Column()
  tenantId: string;

  @Column()
  tenantName: string;

  @Column()
  createdById: string;

  @Column()
  createdByName: string;

  @Column()
  createdByEmail: string;

  @Column({ nullable: true })
  categoryId?: string;

  @Column()
  categoryCode: string;

  @Column()
  categoryName: string;

  @Column()
  subject: string;

  @Column('text')
  description: string;

  @Column({ default: 'MEDIUM' }) // 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW'
  priority: string;

  @Column({ default: 'OPEN' }) // 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  status: string;

  @Column({ default: 24 })
  slaHours: number;

  @Column({ type: 'timestamp' })
  slaDeadline: Date;

  @Column({ default: false })
  isSlaBreached: boolean;

  @Column({ nullable: true })
  assignedToId?: string;

  @Column({ nullable: true })
  assignedToName?: string;

  @Column('jsonb', { default: [] })
  replies: SupportTicketReply[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
