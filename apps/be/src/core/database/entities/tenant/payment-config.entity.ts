import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'tenant', name: 'payment_configs' })
export class PaymentConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 'WESELAJA' })
  activeGateway: string; // WESELAJA, XENDIT, BANK_DIGITALINK

  @Column({ nullable: true })
  weselajaAccessKey: string;

  @Column({ nullable: true })
  weselajaSecretKey: string;

  @Column({ nullable: true })
  weselajaWebhookSecret: string;

  @Column({ nullable: true })
  xenditApiKey: string;

  @Column({ nullable: true })
  xenditWebhookUrl: string;

  @Column({ default: 'PT DigitaLink Global Integration Innovation' })
  bankAccountName: string;

  @Column({ default: 'BCA (Bank Central Asia)' })
  bankName: string;

  @Column({ default: '8830919299' })
  bankAccountNumber: string;

  @Column({ nullable: true })
  updatedBy: string;

  @UpdateDateColumn()
  updatedAt: Date;
}
