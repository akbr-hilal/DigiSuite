export class OrderVoidedEvent {
  constructor(
    public readonly tenantId: string,
    public readonly orderId: string,
    public readonly orderNumber: string,
    public readonly outletId: string,
    public readonly items: Array<{
      productId: string;
      productName: string;
      sku?: string;
      quantity: number;
      price: number;
    }>,
    public readonly totalAmount: number,
    public readonly paidAmount: number,
    public readonly reason?: string,
    public readonly voidedById?: string,
    public readonly voidedByName?: string,
    public readonly voidedAt: Date = new Date(),
  ) {}
}
