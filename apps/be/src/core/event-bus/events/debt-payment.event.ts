export class DebtPaymentEvent {
  constructor(
    public readonly tenantId: string,
    public readonly debtId: string,
    public readonly customerId: string,
    public readonly customerName: string,
    public readonly amount: number,
    public readonly paymentMethod: string,
    public readonly cashierId?: string,
    public readonly cashierName?: string,
    public readonly createdAt: Date = new Date(),
  ) {}
}
