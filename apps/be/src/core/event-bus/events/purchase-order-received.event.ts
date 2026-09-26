export class PurchaseOrderReceivedEvent {
  constructor(
    public readonly tenantId: string,
    public readonly poId: string,
    public readonly poNumber: string,
    public readonly supplierId: string,
    public readonly supplierName: string,
    public readonly outletId: string,
    public readonly outletName: string,
    public readonly totalAmount: number,
    public readonly receivedById?: string,
    public readonly receivedByName?: string,
    public readonly receivedDate: Date = new Date(),
  ) {}
}
