import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'support_ticket_categories', schema: 'tenant' })
export class SupportTicketCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description?: string;

  @Column({ default: 'MEDIUM' }) // 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW'
  priority: string;

  @Column({ default: 24 }) // SLA Response Time in Hours
  slaHours: number;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
