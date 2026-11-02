export class OrderCompletedEvent {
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
      costPrice?: number;
    }>,
    public readonly totalAmount: number,
    public readonly paidAmount: number,
    public readonly paymentMethod: string,
    public readonly customerId?: string,
    public readonly customerName?: string,
    public readonly createdById?: string,
    public readonly createdByName?: string,
    public readonly createdAt: Date = new Date(),
    public readonly taxAmount: number = 0,
  ) {}
}
