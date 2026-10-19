import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Like } from 'typeorm';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { DigiStockMovement, DigiStockMovementReason, DigiStockMovementType } from '../../core/database/entities/tenant/digistock-movement.entity';
import { PosProduct } from '../../core/database/entities/tenant/pos-product.entity';
import { PosCategory } from '../../core/database/entities/tenant/pos-category.entity';
import { OutletStock } from '../../core/database/entities/tenant/outlet-stock.entity';
import { DigiStockTransfer, StockTransferStatus } from '../../core/database/entities/tenant/digistock-transfer.entity';
import { DigiStockTransferItem } from '../../core/database/entities/tenant/digistock-transfer-item.entity';
import { DigiStockSupplier } from '../../core/database/entities/tenant/digistock-supplier.entity';
import { DigiStockPurchaseOrder, PurchaseOrderStatus } from '../../core/database/entities/tenant/digistock-purchase-order.entity';
import { DigiStockPurchaseOrderItem } from '../../core/database/entities/tenant/digistock-purchase-order-item.entity';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { OrderCompletedEvent } from '../../core/event-bus/events/order-completed.event';
import { OrderVoidedEvent } from '../../core/event-bus/events/order-voided.event';
import { PurchaseOrderReceivedEvent } from '../../core/event-bus/events/purchase-order-received.event';

export interface AdjustStockDto {
  productId: string;
  adjustmentType: 'RESTOCK' | 'DAMAGE_SPOILED' | 'MANUAL_ADJUSTMENT';
  quantity: number;
  notes?: string;
  outletId?: string;
}

export interface CreateStockTransferDto {
  fromOutletId: string;
  toOutletId: string;
  notes?: string;
  items: Array<{
    productId: string;
    quantity: number;
    notes?: string;
  }>;
}

export interface CreateSupplierDto {
  code?: string;
  name: string;
  contactPerson?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  category?: string;
  paymentTerms?: string;
}

export interface UpdateSupplierDto extends Partial<CreateSupplierDto> {
  isActive?: boolean;
}

export interface CreatePurchaseOrderDto {
  supplierId: string;
  outletId: string;
  orderDate?: string;
  expectedDate?: string;
  notes?: string;
  items: Array<{
    productId: string;
    orderedQuantity: number;
    unitCost: number;
    unit?: string;
  }>;
}

export interface ReceivePurchaseOrderDto {
  receivedDate?: string;
  notes?: string;
  items?: Array<{
    productId: string;
    receivedQuantity: number;
  }>;
}

export interface ImportStockItemRowDto {
  sku?: string;
  name: string;
  category?: string;
  price?: number;
  costPrice?: number;
  stock: number;
  minStock?: number;
  unit?: string;
  shelfLocation?: string;
}

export interface ImportStockExcelDto {
  outletId: string;
  mode?: 'UPSERT' | 'CREATE_ONLY';
  items: ImportStockItemRowDto[];
}

@Injectable()
export class DigiStockService {
  private readonly logger = new Logger(DigiStockService.name);

  constructor(
    @InjectRepository(DigiStockMovement)
    private readonly movementRepo: Repository<DigiStockMovement>,

    @InjectRepository(PosProduct)
    private readonly productRepo: Repository<PosProduct>,

    @InjectRepository(PosCategory)
    private readonly categoryRepo: Repository<PosCategory>,

    @InjectRepository(OutletStock)
    private readonly outletStockRepo: Repository<OutletStock>,

    @InjectRepository(DigiStockTransfer)
    private readonly transferRepo: Repository<DigiStockTransfer>,

    @InjectRepository(DigiStockTransferItem)
    private readonly transferItemRepo: Repository<DigiStockTransferItem>,

    @InjectRepository(DigiStockSupplier)
    private readonly supplierRepo: Repository<DigiStockSupplier>,

    @InjectRepository(DigiStockPurchaseOrder)
    private readonly poRepo: Repository<DigiStockPurchaseOrder>,

    @InjectRepository(DigiStockPurchaseOrderItem)
    private readonly poItemRepo: Repository<DigiStockPurchaseOrderItem>,

    @InjectRepository(Outlet)
    private readonly outletRepo: Repository<Outlet>,

    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Helper: Get or initialize OutletStock record for a specific (tenantId, outletId, productId)
   */
  private async getOrCreateOutletStock(tenantId: string, outletId: string, productId: string): Promise<OutletStock> {
    let outletStock = await this.outletStockRepo.findOne({
      where: { tenantId, outletId, productId },
    });

    if (!outletStock) {
      const product = await this.productRepo.findOne({ where: { id: productId, tenantId } });
      outletStock = this.outletStockRepo.create({
        tenantId,
        outletId,
        productId,
        stock: 0,
        minStock: 5,
        costPrice: product ? Number(product.costPrice || 0) : 0,
      });
      outletStock = await this.outletStockRepo.save(outletStock);
    }

    return outletStock;
  }

  /**
   * Helper: Synchronize total aggregate stock in PosProduct table
   */
  private async syncAggregateProductStock(tenantId: string, productId: string) {
    const totalStockRes = await this.outletStockRepo
      .createQueryBuilder('os')
      .select('COALESCE(SUM(os.stock), 0)', 'totalStock')
      .where('os.tenantId = :tenantId AND os.productId = :productId', { tenantId, productId })
      .getRawOne();
    const totalStock = parseInt(totalStockRes?.totalStock || '0', 10);
    await this.productRepo.update({ id: productId, tenantId }, { stock: totalStock });
  }

  // ===========================================================================
  // 1. Cross-Module Event Listeners (POS Sales & Void)
  // ===========================================================================
  @OnEvent('order.completed')
  async handleOrderCompleted(event: OrderCompletedEvent) {
    try {
      if (!event.items || event.items.length === 0) return;

      for (const item of event.items) {
        if (!item.productId) continue;

        let previousStock = 0;
        let currentStock = 0;

        if (event.outletId) {
          await this.getOrCreateOutletStock(event.tenantId, event.outletId, item.productId);

          // Atomic SQL Decrement to prevent concurrency lost updates
          await this.outletStockRepo
            .createQueryBuilder()
            .update(OutletStock)
            .set({
              stock: () => `GREATEST(0, stock - ${Number(item.quantity)})`,
            })
            .where('tenantId = :tenantId AND outletId = :outletId AND productId = :productId', {
              tenantId: event.tenantId,
              outletId: event.outletId,
              productId: item.productId,
            })
            .execute();

          const updatedStock = await this.outletStockRepo.findOne({
            where: { tenantId: event.tenantId, outletId: event.outletId, productId: item.productId },
          });
          currentStock = updatedStock ? Number(updatedStock.stock) : 0;
          previousStock = currentStock + Number(item.quantity);
          await this.syncAggregateProductStock(event.tenantId, item.productId);
        } else {
          const prod = await this.productRepo.findOne({ where: { id: item.productId, tenantId: event.tenantId } });
          currentStock = prod ? prod.stock : 0;
          previousStock = currentStock + Number(item.quantity);
        }

        const movement = this.movementRepo.create({
          tenantId: event.tenantId,
          outletId: event.outletId,
          productId: item.productId,
          productName: item.productName || 'Produk',
          sku: item.sku,
          type: 'OUT',
          quantity: Number(item.quantity),
          previousStock,
          currentStock,
          reason: 'POS_SALE',
          referenceId: event.orderId,
          notes: `Penjualan POS #${event.orderNumber} (${event.customerName || 'Pelanggan Umum'})`,
          createdById: event.createdById,
          createdByName: event.createdByName,
        });

        await this.movementRepo.save(movement);
      }

      this.logger.log(
        `[DigiStock Auto-Sync] Mutasi stok cabang untuk Order #${event.orderNumber} (${event.items.length} item) berhasil dicatat.`
      );
    } catch (err: any) {
      this.logger.error(`[DigiStock Auto-Sync Error] Gagal mencatat order.completed: ${err.message}`);
    }
  }

  @OnEvent('order.voided')
  async handleOrderVoided(event: OrderVoidedEvent) {
    try {
      if (!event.items || event.items.length === 0) return;

      for (const item of event.items) {
        if (!item.productId) continue;

        let previousStock = 0;
        let currentStock = 0;

        if (event.outletId) {
          await this.getOrCreateOutletStock(event.tenantId, event.outletId, item.productId);

          // Atomic SQL Increment on Void Restore
          await this.outletStockRepo
            .createQueryBuilder()
            .update(OutletStock)
            .set({
              stock: () => `stock + ${Number(item.quantity)}`,
            })
            .where('tenantId = :tenantId AND outletId = :outletId AND productId = :productId', {
              tenantId: event.tenantId,
              outletId: event.outletId,
              productId: item.productId,
            })
            .execute();

          const updatedStock = await this.outletStockRepo.findOne({
            where: { tenantId: event.tenantId, outletId: event.outletId, productId: item.productId },
          });
          currentStock = updatedStock ? Number(updatedStock.stock) : 0;
          previousStock = Math.max(0, currentStock - Number(item.quantity));
          await this.syncAggregateProductStock(event.tenantId, item.productId);
        } else {
          const prod = await this.productRepo.findOne({ where: { id: item.productId, tenantId: event.tenantId } });
          currentStock = prod ? prod.stock : 0;
          previousStock = Math.max(0, currentStock - Number(item.quantity));
        }

        const movement = this.movementRepo.create({
          tenantId: event.tenantId,
          outletId: event.outletId,
          productId: item.productId,
          productName: item.productName || 'Produk',
          sku: item.sku,
          type: 'IN',
          quantity: Number(item.quantity),
          previousStock,
          currentStock,
          reason: 'POS_VOID_RESTORE',
          referenceId: event.orderId,
          notes: `Pembatalan Void Order #${event.orderNumber}: ${event.reason || 'Dibatalkan Kasir/Manager'}`,
          createdById: event.voidedById,
          createdByName: event.voidedByName,
        });

        await this.movementRepo.save(movement);
      }

      this.logger.log(
        `[DigiStock Auto-Sync] Pengembalian stok void cabang untuk Order #${event.orderNumber} berhasil dicatat.`
      );
    } catch (err: any) {
      this.logger.error(`[DigiStock Auto-Sync Error] Gagal mencatat order.voided: ${err.message}`);
    }
  }

  // ===========================================================================
  // 2. Inventory Summary (Multi-Branch Scoped)
  // ===========================================================================
  async getInventorySummary(tenantId: string, outletId?: string) {
    const products = await this.productRepo.find({
      where: { tenantId, isActive: true },
    });

    let safeStockItems = 0;
    let lowStockItems = 0;
    let outOfStockItems = 0;
    let totalAssetValue = 0;

    if (outletId && outletId !== 'ALL') {
      const outletStocks = await this.outletStockRepo.find({
        where: { tenantId, outletId },
      });
      const stockMap = new Map<string, number>();
      const minStockMap = new Map<string, number>();
      outletStocks.forEach((os) => {
        stockMap.set(os.productId, Number(os.stock || 0));
        minStockMap.set(os.productId, Number(os.minStock || 5));
      });

      products.forEach((p) => {
        const stock = stockMap.get(p.id) ?? 0;
        const minStock = minStockMap.get(p.id) ?? 5;
        const price = Number(p.price || 0);
        totalAssetValue += stock * price;

        if (stock <= 0) {
          outOfStockItems += 1;
        } else if (stock <= minStock) {
          lowStockItems += 1;
        } else {
          safeStockItems += 1;
        }
      });
    } else {
      products.forEach((p) => {
        const stock = Number(p.stock || 0);
        const price = Number(p.price || 0);
        totalAssetValue += stock * price;

        if (stock <= 0) {
          outOfStockItems += 1;
        } else if (stock <= 5) {
          lowStockItems += 1;
        } else {
          safeStockItems += 1;
        }
      });
    }

    return {
      module: 'DigiStock',
      tenantId,
      outletId: outletId || 'ALL',
      status: 'Active',
      stats: {
        totalItems: products.length,
        safeStockItems,
        lowStockItems,
        outOfStockItems,
        totalAssetValue,
      },
    };
  }

  // ===========================================================================
  // 3. Stock Items List (Multi-Branch Scoped)
  // ===========================================================================
  async getStockItems(
    tenantId: string,
    query?: {
      outletId?: string;
      search?: string;
      categoryId?: string;
      status?: string;
    }
  ) {
    const qb = this.productRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'c')
      .where('p.tenantId = :tenantId', { tenantId })
      .andWhere('p.isActive = :isActive', { isActive: true })
      .orderBy('p.name', 'ASC');

    if (query?.categoryId && query.categoryId !== 'ALL') {
      qb.andWhere('p.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    if (query?.search) {
      qb.andWhere('(p.name ILIKE :q OR p.sku ILIKE :q)', { q: `%${query.search}%` });
    }

    const rawProducts = await qb.getMany();

    let stockMap = new Map<string, number>();
    let minStockMap = new Map<string, number>();
    let shelfMap = new Map<string, string>();

    if (query?.outletId && query.outletId !== 'ALL') {
      const outletStocks = await this.outletStockRepo.find({
        where: { tenantId, outletId: query.outletId },
      });
      outletStocks.forEach((os) => {
        stockMap.set(os.productId, Number(os.stock || 0));
        minStockMap.set(os.productId, Number(os.minStock || 5));
        if (os.shelfLocation) shelfMap.set(os.productId, os.shelfLocation);
      });
    }

    const items = rawProducts.map((p) => {
      const stock = query?.outletId && query.outletId !== 'ALL'
        ? (stockMap.get(p.id) ?? 0)
        : Number(p.stock || 0);

      const minStock = query?.outletId && query.outletId !== 'ALL'
        ? (minStockMap.get(p.id) ?? 5)
        : 5;

      let status: 'AMAN' | 'MENIPIS' | 'HABIS' = 'AMAN';
      if (stock <= 0) {
        status = 'HABIS';
      } else if (stock <= minStock) {
        status = 'MENIPIS';
      }

      return {
        id: p.id,
        sku: p.sku || '-',
        name: p.name,
        category: p.category?.name || 'Umum',
        categoryId: p.categoryId,
        stock,
        unit: p.unit || 'Pcs',
        price: Number(p.price || 0),
        costPrice: Number(p.costPrice || 0),
        minStock,
        status,
        shelfLocation: shelfMap.get(p.id) || null,
        imageUrl: p.imageUrl,
        outletId: query?.outletId || null,
      };
    });

    if (query?.status && query.status !== 'ALL') {
      return items.filter((i) => i.status === query.status);
    }

    return items;
  }

  // ===========================================================================
  // 4. Stock Adjustment / Opname (Multi-Branch Scoped)
  // ===========================================================================
  async adjustStock(tenantId: string, userId: string, userName: string, dto: AdjustStockDto) {
    const prod = await this.productRepo.findOne({
      where: { id: dto.productId, tenantId },
    });

    if (!prod) {
      throw new NotFoundException('Produk tidak ditemukan.');
    }

    let prevStock = 0;
    let newStock = 0;
    let movType: DigiStockMovementType = 'ADJUSTMENT';
    let movReason: DigiStockMovementReason = 'MANUAL_ADJUSTMENT';
    const qty = Number(dto.quantity);

    if (dto.outletId) {
      const outletStock = await this.getOrCreateOutletStock(tenantId, dto.outletId, dto.productId);
      prevStock = Number(outletStock.stock || 0);

      if (dto.adjustmentType === 'RESTOCK') {
        if (qty <= 0) throw new BadRequestException('Jumlah restock harus lebih dari 0.');
        newStock = prevStock + qty;
        movType = 'IN';
        movReason = 'RESTOCK';
      } else if (dto.adjustmentType === 'DAMAGE_SPOILED') {
        if (qty <= 0) throw new BadRequestException('Jumlah barang rusak harus lebih dari 0.');
        newStock = Math.max(0, prevStock - qty);
        movType = 'OUT';
        movReason = 'DAMAGE_SPOILED';
      } else if (dto.adjustmentType === 'MANUAL_ADJUSTMENT') {
        if (qty < 0) throw new BadRequestException('Jumlah fisik baru tidak boleh negatif.');
        newStock = qty;
        movType = newStock >= prevStock ? 'IN' : 'OUT';
        movReason = 'MANUAL_ADJUSTMENT';
      }

      outletStock.stock = newStock;
      await this.outletStockRepo.save(outletStock);
      await this.syncAggregateProductStock(tenantId, prod.id);
    } else {
      prevStock = Number(prod.stock || 0);
      if (dto.adjustmentType === 'RESTOCK') {
        if (qty <= 0) throw new BadRequestException('Jumlah restock harus lebih dari 0.');
        newStock = prevStock + qty;
        movType = 'IN';
        movReason = 'RESTOCK';
      } else if (dto.adjustmentType === 'DAMAGE_SPOILED') {
        if (qty <= 0) throw new BadRequestException('Jumlah barang rusak harus lebih dari 0.');
        newStock = Math.max(0, prevStock - qty);
        movType = 'OUT';
        movReason = 'DAMAGE_SPOILED';
      } else if (dto.adjustmentType === 'MANUAL_ADJUSTMENT') {
        if (qty < 0) throw new BadRequestException('Jumlah fisik baru tidak boleh negatif.');
        newStock = qty;
        movType = newStock >= prevStock ? 'IN' : 'OUT';
        movReason = 'MANUAL_ADJUSTMENT';
      }
      prod.stock = newStock;
      await this.productRepo.save(prod);
    }

    const movement = this.movementRepo.create({
      tenantId,
      outletId: dto.outletId,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      type: movType,
      quantity: Math.abs(newStock - prevStock),
      previousStock: prevStock,
      currentStock: newStock,
      reason: movReason,
      notes: dto.notes || `Stock Opname: ${movReason}`,
      createdById: userId,
      createdByName: userName,
    });

    await this.movementRepo.save(movement);

    // Cross-Module Auto-Sync: Record initial stock setup (from 0 stock) as business inventory equity in CashDigi
    if (prevStock === 0 && newStock > 0) {
      try {
        const unitVal = Number(prod.costPrice || prod.price || 0);
        const addedVal = newStock * unitVal;
        if (addedVal > 0) {
          this.eventEmitter.emit('stock.initial_valued', {
            tenantId,
            outletId: dto.outletId,
            totalAssetValue: addedVal,
            productCount: 1,
            createdById: userId,
            createdByName: userName,
          });
        }
      } catch (evtErr: any) {
        this.logger.warn(`Failed to emit stock.initial_valued after adjustStock: ${evtErr.message}`);
      }
    }

    return {
      success: true,
      message: `Stok produk "${prod.name}" berhasil disesuaikan dari ${prevStock} menjadi ${newStock} ${prod.unit || 'unit'}.`,
      product: prod,
      movement,
    };
  }

  // ===========================================================================
  // 5. Stock Movements Ledger (Kartu Stok)
  // ===========================================================================
  async getStockMovements(
    tenantId: string,
    query?: {
      outletId?: string;
      productId?: string;
      type?: string;
      reason?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = Math.max(1, Number(query?.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query?.limit || 50)));
    const skip = (page - 1) * limit;

    const qb = this.movementRepo
      .createQueryBuilder('m')
      .where('m.tenantId = :tenantId', { tenantId })
      .orderBy('m.createdAt', 'DESC');

    if (query?.outletId && query.outletId !== 'ALL') {
      qb.andWhere('m.outletId = :outletId', { outletId: query.outletId });
    }

    if (query?.productId) {
      qb.andWhere('m.productId = :productId', { productId: query.productId });
    }

    if (query?.type && query.type !== 'ALL') {
      qb.andWhere('m.type = :type', { type: query.type });
    }

    if (query?.reason && query.reason !== 'ALL') {
      qb.andWhere('m.reason = :reason', { reason: query.reason });
    }

    const [items, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ===========================================================================
  // 6. Inter-Branch Stock Transfers (Mutasi Stok Antar Cabang)
  // ===========================================================================
  async createTransfer(tenantId: string, userId: string, userName: string, dto: CreateStockTransferDto) {
    if (!dto.fromOutletId || !dto.toOutletId) {
      throw new BadRequestException('Cabang asal dan cabang tujuan wajib dipilih.');
    }
    if (dto.fromOutletId === dto.toOutletId) {
      throw new BadRequestException('Cabang asal dan cabang tujuan tidak boleh sama.');
    }
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Minimal harus memilih 1 produk untuk transfer stok.');
    }

    const [fromOutlet, toOutlet] = await Promise.all([
      this.outletRepo.findOne({ where: { id: dto.fromOutletId, tenantId } }),
      this.outletRepo.findOne({ where: { id: dto.toOutletId, tenantId } }),
    ]);

    if (!fromOutlet || !toOutlet) {
      throw new NotFoundException('Cabang asal atau cabang tujuan tidak valid.');
    }

    // Validate available stock at source outlet
    const transferItems: DigiStockTransferItem[] = [];
    let totalQuantity = 0;

    for (const itemDto of dto.items) {
      if (itemDto.quantity <= 0) {
        throw new BadRequestException('Jumlah transfer setiap produk harus lebih dari 0.');
      }

      const prod = await this.productRepo.findOne({ where: { id: itemDto.productId, tenantId } });
      if (!prod) throw new NotFoundException(`Produk dengan ID ${itemDto.productId} tidak ditemukan.`);

      const sourceStock = await this.getOrCreateOutletStock(tenantId, dto.fromOutletId, itemDto.productId);
      if (Number(sourceStock.stock || 0) < Number(itemDto.quantity)) {
        throw new BadRequestException(
          `Stok "${prod.name}" di ${fromOutlet.name} tidak mencukupi (Tersedia: ${sourceStock.stock}, Diminta: ${itemDto.quantity}).`
        );
      }

      const item = this.transferItemRepo.create({
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        quantity: Number(itemDto.quantity),
        unit: prod.unit || 'Pcs',
        notes: itemDto.notes,
      });
      transferItems.push(item);
      totalQuantity += Number(itemDto.quantity);
    }

    // Generate unique Transfer Number: TRF-YYYYMMDD-XXXX
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const countToday = await this.transferRepo.count({
      where: { tenantId, transferNumber: Like(`TRF-${dateStr}%`) },
    });
    const seq = String(countToday + 1).padStart(4, '0');
    const transferNumber = `TRF-${dateStr}-${seq}`;

    const transfer = this.transferRepo.create({
      tenantId,
      transferNumber,
      fromOutletId: fromOutlet.id,
      fromOutletName: fromOutlet.name,
      toOutletId: toOutlet.id,
      toOutletName: toOutlet.name,
      status: 'PENDING',
      totalItems: transferItems.length,
      totalQuantity,
      notes: dto.notes,
      requestedById: userId,
      requestedByName: userName,
      items: transferItems,
    });

    return this.transferRepo.save(transfer);
  }

  async getTransfers(
    tenantId: string,
    query?: {
      status?: string;
      fromOutletId?: string;
      toOutletId?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = Math.max(1, Number(query?.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query?.limit || 20)));
    const skip = (page - 1) * limit;

    const qb = this.transferRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.items', 'items')
      .where('t.tenantId = :tenantId', { tenantId })
      .orderBy('t.createdAt', 'DESC');

    if (query?.status && query.status !== 'ALL') {
      qb.andWhere('t.status = :status', { status: query.status });
    }

    if (query?.fromOutletId && query.fromOutletId !== 'ALL') {
      qb.andWhere('t.fromOutletId = :fromOutletId', { fromOutletId: query.fromOutletId });
    }

    if (query?.toOutletId && query.toOutletId !== 'ALL') {
      qb.andWhere('t.toOutletId = :toOutletId', { toOutletId: query.toOutletId });
    }

    if (query?.search) {
      qb.andWhere('(t.transferNumber ILIKE :q OR t.notes ILIKE :q)', { q: `%${query.search}%` });
    }

    const [items, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getTransferById(tenantId: string, id: string) {
    const transfer = await this.transferRepo.findOne({
      where: { id, tenantId },
      relations: ['items'],
    });
    if (!transfer) throw new NotFoundException('Transfer stok tidak ditemukan.');
    return transfer;
  }

  async shipTransfer(tenantId: string, id: string, userId: string, userName: string) {
    const transfer = await this.getTransferById(tenantId, id);
    if (transfer.status !== 'PENDING') {
      throw new BadRequestException(`Transfer tidak dapat dikirim karena berstatus ${transfer.status}.`);
    }

    // Deduct stock from source outlet
    for (const item of transfer.items) {
      const sourceStock = await this.getOrCreateOutletStock(tenantId, transfer.fromOutletId, item.productId);
      const prevStock = Number(sourceStock.stock || 0);
      const currentStock = Math.max(0, prevStock - Number(item.quantity));
      sourceStock.stock = currentStock;
      await this.outletStockRepo.save(sourceStock);
      await this.syncAggregateProductStock(tenantId, item.productId);

      const movement = this.movementRepo.create({
        tenantId,
        outletId: transfer.fromOutletId,
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        type: 'OUT',
        quantity: item.quantity,
        previousStock: prevStock,
        currentStock,
        reason: 'TRANSFER_OUT',
        referenceId: transfer.transferNumber,
        notes: `Pengiriman Transfer Stok #${transfer.transferNumber} ke ${transfer.toOutletName}`,
        createdById: userId,
        createdByName: userName,
      });
      await this.movementRepo.save(movement);
    }

    transfer.status = 'IN_TRANSIT';
    transfer.shippedAt = new Date();
    transfer.approvedById = userId;
    transfer.approvedByName = userName;

    await this.transferRepo.save(transfer);
    return {
      success: true,
      message: `Transfer #${transfer.transferNumber} berhasil dikirim dari ${transfer.fromOutletName}.`,
      transfer,
    };
  }

  async receiveTransfer(tenantId: string, id: string, userId: string, userName: string) {
    const transfer = await this.getTransferById(tenantId, id);
    if (transfer.status !== 'IN_TRANSIT' && transfer.status !== 'PENDING') {
      throw new BadRequestException(`Transfer berstatus ${transfer.status} tidak dapat diterima.`);
    }

    // If still PENDING (instant receive flow), deduct from source first
    if (transfer.status === 'PENDING') {
      await this.shipTransfer(tenantId, id, userId, userName);
    }

    // Add stock to destination outlet
    for (const item of transfer.items) {
      const destStock = await this.getOrCreateOutletStock(tenantId, transfer.toOutletId, item.productId);
      const prevStock = Number(destStock.stock || 0);
      const currentStock = prevStock + Number(item.quantity);
      destStock.stock = currentStock;
      await this.outletStockRepo.save(destStock);
      await this.syncAggregateProductStock(tenantId, item.productId);

      const movement = this.movementRepo.create({
        tenantId,
        outletId: transfer.toOutletId,
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        type: 'IN',
        quantity: item.quantity,
        previousStock: prevStock,
        currentStock,
        reason: 'TRANSFER_IN',
        referenceId: transfer.transferNumber,
        notes: `Penerimaan Transfer Stok #${transfer.transferNumber} dari ${transfer.fromOutletName}`,
        createdById: userId,
        createdByName: userName,
      });
      await this.movementRepo.save(movement);
    }

    transfer.status = 'COMPLETED';
    transfer.receivedAt = new Date();
    transfer.receivedById = userId;
    transfer.receivedByName = userName;

    await this.transferRepo.save(transfer);
    return {
      success: true,
      message: `Transfer #${transfer.transferNumber} berhasil diterima di ${transfer.toOutletName}.`,
      transfer,
    };
  }

  async cancelTransfer(tenantId: string, id: string, userId: string, userName: string, reason?: string) {
    const transfer = await this.getTransferById(tenantId, id);
    if (transfer.status === 'COMPLETED' || transfer.status === 'CANCELLED') {
      throw new BadRequestException(`Transfer berstatus ${transfer.status} tidak dapat dibatalkan.`);
    }

    // If was IN_TRANSIT, restore stock back to source outlet
    if (transfer.status === 'IN_TRANSIT') {
      for (const item of transfer.items) {
        const sourceStock = await this.getOrCreateOutletStock(tenantId, transfer.fromOutletId, item.productId);
        const prevStock = Number(sourceStock.stock || 0);
        const currentStock = prevStock + Number(item.quantity);
        sourceStock.stock = currentStock;
        await this.outletStockRepo.save(sourceStock);
        await this.syncAggregateProductStock(tenantId, item.productId);

        const movement = this.movementRepo.create({
          tenantId,
          outletId: transfer.fromOutletId,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          type: 'IN',
          quantity: item.quantity,
          previousStock: prevStock,
          currentStock,
          reason: 'TRANSFER_IN',
          referenceId: transfer.transferNumber,
          notes: `Pembatalan Transfer #${transfer.transferNumber}: ${reason || 'Dibatalkan'}`,
          createdById: userId,
          createdByName: userName,
        });
        await this.movementRepo.save(movement);
      }
    }

    transfer.status = 'CANCELLED';
    transfer.notes = `${transfer.notes ? transfer.notes + ' | ' : ''}Dibatalkan: ${reason || 'Tanpa keterangan'}`;
    await this.transferRepo.save(transfer);

    return {
      success: true,
      message: `Transfer #${transfer.transferNumber} berhasil dibatalkan.`,
      transfer,
    };
  }

  // ===========================================================================
  // 7. Suppliers Management (Master Pemasok)
  // ===========================================================================
  async getSuppliers(tenantId: string, query?: { search?: string; category?: string; isActive?: boolean }) {
    const qb = this.supplierRepo
      .createQueryBuilder('s')
      .where('s.tenantId = :tenantId', { tenantId })
      .orderBy('s.name', 'ASC');

    if (query?.category && query.category !== 'ALL') {
      qb.andWhere('s.category = :cat', { cat: query.category });
    }

    if (query?.isActive !== undefined) {
      qb.andWhere('s.isActive = :act', { act: query.isActive });
    }

    if (query?.search) {
      qb.andWhere('(s.name ILIKE :q OR s.code ILIKE :q OR s.contactPerson ILIKE :q)', { q: `%${query.search}%` });
    }

    return qb.getMany();
  }

  async createSupplier(tenantId: string, dto: CreateSupplierDto) {
    let code = dto.code?.trim().toUpperCase();
    if (!code) {
      const count = await this.supplierRepo.count({ where: { tenantId } });
      code = `SUP-${String(count + 1).padStart(3, '0')}`;
    }

    const supplier = this.supplierRepo.create({
      tenantId,
      code,
      name: dto.name,
      contactPerson: dto.contactPerson,
      phoneNumber: dto.phoneNumber,
      email: dto.email,
      address: dto.address,
      category: dto.category || 'Bahan Baku',
      paymentTerms: dto.paymentTerms || 'COD',
      isActive: true,
    });

    return this.supplierRepo.save(supplier);
  }

  async updateSupplier(tenantId: string, id: string, dto: UpdateSupplierDto) {
    const supplier = await this.supplierRepo.findOne({ where: { id, tenantId } });
    if (!supplier) throw new NotFoundException('Pemasok tidak ditemukan.');

    Object.assign(supplier, dto);
    return this.supplierRepo.save(supplier);
  }

  async deleteSupplier(tenantId: string, id: string) {
    const supplier = await this.supplierRepo.findOne({ where: { id, tenantId } });
    if (!supplier) throw new NotFoundException('Pemasok tidak ditemukan.');

    supplier.isActive = false;
    await this.supplierRepo.save(supplier);
    return { success: true, message: `Pemasok "${supplier.name}" berhasil dinonaktifkan.` };
  }

  // ===========================================================================
  // 8. Purchase Orders & Supplier Receiving (Pengadaan Masuk PO)
  // ===========================================================================
  async createPurchaseOrder(tenantId: string, userId: string, userName: string, dto: CreatePurchaseOrderDto) {
    if (!dto.supplierId || !dto.outletId) {
      throw new BadRequestException('Supplier dan cabang tujuan penerimaan wajib dipilih.');
    }
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Rincian item pesanan pembelian (PO) tidak boleh kosong.');
    }

    const [supplier, outlet] = await Promise.all([
      this.supplierRepo.findOne({ where: { id: dto.supplierId, tenantId } }),
      this.outletRepo.findOne({ where: { id: dto.outletId, tenantId } }),
    ]);

    if (!supplier) throw new NotFoundException('Supplier tidak ditemukan.');
    if (!outlet) throw new NotFoundException('Cabang tujuan tidak ditemukan.');

    let totalAmount = 0;
    const poItems: DigiStockPurchaseOrderItem[] = [];

    for (const itemDto of dto.items) {
      if (itemDto.orderedQuantity <= 0) {
        throw new BadRequestException('Jumlah pesanan barang harus lebih dari 0.');
      }
      const prod = await this.productRepo.findOne({ where: { id: itemDto.productId, tenantId } });
      if (!prod) throw new NotFoundException(`Produk dengan ID ${itemDto.productId} tidak ditemukan.`);

      const unitCost = Number(itemDto.unitCost || prod.costPrice || 0);
      const subtotal = unitCost * Number(itemDto.orderedQuantity);
      totalAmount += subtotal;

      const poItem = this.poItemRepo.create({
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        orderedQuantity: Number(itemDto.orderedQuantity),
        receivedQuantity: 0,
        unitCost,
        subtotal,
        unit: itemDto.unit || prod.unit || 'Pcs',
      });
      poItems.push(poItem);
    }

    // Generate PO Number: PO-YYYYMMDD-XXXX
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const countToday = await this.poRepo.count({
      where: { tenantId, poNumber: Like(`PO-${dateStr}%`) },
    });
    const seq = String(countToday + 1).padStart(4, '0');
    const poNumber = `PO-${dateStr}-${seq}`;

    const po = this.poRepo.create({
      tenantId,
      poNumber,
      supplierId: supplier.id,
      supplierName: supplier.name,
      outletId: outlet.id,
      outletName: outlet.name,
      status: 'ORDERED',
      totalAmount,
      orderDate: dto.orderDate ? new Date(dto.orderDate) : new Date(),
      expectedDate: dto.expectedDate ? new Date(dto.expectedDate) : null,
      paymentStatus: 'UNPAID',
      notes: dto.notes,
      createdById: userId,
      createdByName: userName,
      items: poItems,
    });

    return this.poRepo.save(po);
  }

  async getPurchaseOrders(
    tenantId: string,
    query?: {
      status?: string;
      supplierId?: string;
      outletId?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = Math.max(1, Number(query?.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query?.limit || 20)));
    const skip = (page - 1) * limit;

    const qb = this.poRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.items', 'items')
      .where('p.tenantId = :tenantId', { tenantId })
      .orderBy('p.createdAt', 'DESC');

    if (query?.status && query.status !== 'ALL') {
      qb.andWhere('p.status = :status', { status: query.status });
    }

    if (query?.supplierId && query.supplierId !== 'ALL') {
      qb.andWhere('p.supplierId = :supplierId', { supplierId: query.supplierId });
    }

    if (query?.outletId && query.outletId !== 'ALL') {
      qb.andWhere('p.outletId = :outletId', { outletId: query.outletId });
    }

    if (query?.search) {
      qb.andWhere('(p.poNumber ILIKE :q OR p.supplierName ILIKE :q OR p.notes ILIKE :q)', { q: `%${query.search}%` });
    }

    const [items, total] = await qb.skip(skip).take(limit).getManyAndCount();
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getPurchaseOrderById(tenantId: string, id: string) {
    const po = await this.poRepo.findOne({
      where: { id, tenantId },
      relations: ['items'],
    });
    if (!po) throw new NotFoundException('Purchase order tidak ditemukan.');
    return po;
  }

  async receivePurchaseOrder(tenantId: string, id: string, userId: string, userName: string, dto?: ReceivePurchaseOrderDto) {
    const po = await this.getPurchaseOrderById(tenantId, id);
    if (po.status === 'RECEIVED' || po.status === 'CANCELLED') {
      throw new BadRequestException(`Purchase Order berstatus ${po.status} tidak dapat diterima ulang.`);
    }

    // Auto-update stock at destination outlet
    for (const poItem of po.items) {
      const incomingQty = Number(poItem.orderedQuantity || 0);
      poItem.receivedQuantity = incomingQty;
      await this.poItemRepo.save(poItem);

      const outletStock = await this.getOrCreateOutletStock(tenantId, po.outletId, poItem.productId);
      const prevStock = Number(outletStock.stock || 0);
      const currentStock = prevStock + incomingQty;
      outletStock.stock = currentStock;
      if (poItem.unitCost > 0) {
        outletStock.costPrice = poItem.unitCost;
      }
      await this.outletStockRepo.save(outletStock);
      await this.syncAggregateProductStock(tenantId, poItem.productId);

      const movement = this.movementRepo.create({
        tenantId,
        outletId: po.outletId,
        productId: poItem.productId,
        productName: poItem.productName,
        sku: poItem.sku,
        type: 'IN',
        quantity: incomingQty,
        previousStock: prevStock,
        currentStock,
        reason: 'RESTOCK',
        referenceId: po.poNumber,
        notes: `Penerimaan PO #${po.poNumber} dari ${po.supplierName} di ${po.outletName}`,
        createdById: userId,
        createdByName: userName,
      });
      await this.movementRepo.save(movement);
    }

    po.status = 'RECEIVED';
    po.receivedDate = dto?.receivedDate ? new Date(dto.receivedDate) : new Date();
    if (dto?.notes) {
      po.notes = `${po.notes ? po.notes + ' | ' : ''}${dto.notes}`;
    }

    await this.poRepo.save(po);

    // Cross-Module Auto-Sync: Emit po.received event so CashDigi records expense / uang keluar
    try {
      this.eventEmitter.emit(
        'po.received',
        new PurchaseOrderReceivedEvent(
          tenantId,
          po.id,
          po.poNumber,
          po.supplierId,
          po.supplierName,
          po.outletId,
          po.outletName,
          Number(po.totalAmount || 0),
          userId,
          userName,
          po.receivedDate || new Date(),
        ),
      );
      this.logger.log(`[DigiStock Event] po.received emitted for PO #${po.poNumber} (${po.supplierName})`);
    } catch (eventErr: any) {
      this.logger.error(`[DigiStock Event Error] Gagal emit po.received: ${eventErr.message}`);
    }

    return {
      success: true,
      message: `Penerimaan barang PO #${po.poNumber} berhasil. Stok cabang ${po.outletName} telah diperbarui.`,
      purchaseOrder: po,
    };
  }

  // ===========================================================================
  // 8. Multi-Branch Consolidation & Stock Detection (Owner Executive View)
  // ===========================================================================
  async getConsolidationReport(tenantId: string) {
    const outlets = await this.outletRepo.find({
      where: { tenantId, isActive: true },
      order: { isMain: 'DESC', name: 'ASC' },
    });

    const products = await this.productRepo.find({
      where: { tenantId, isActive: true },
      relations: ['category'],
      order: { name: 'ASC' },
    });

    const outletStocks = await this.outletStockRepo.find({
      where: { tenantId },
    });

    const stockMap = new Map<string, OutletStock>();
    outletStocks.forEach((os) => {
      stockMap.set(`${os.outletId}_${os.productId}`, os);
    });

    let overallTotalUnits = 0;
    let overallTotalValuation = 0;
    let criticalDisparitiesCount = 0;

    const branchSummaries = outlets.map((outlet) => {
      let totalStock = 0;
      let totalAssetValue = 0;
      let safeCount = 0;
      let lowStockCount = 0;
      let outOfStockCount = 0;

      products.forEach((prod) => {
        const os = stockMap.get(`${outlet.id}_${prod.id}`);
        const stock = os ? Number(os.stock || 0) : 0;
        const minStock = os ? Number(os.minStock || 5) : 5;
        const costPrice =
          os && Number(os.costPrice || 0) > 0
            ? Number(os.costPrice)
            : Number(prod.costPrice || prod.price || 0);

        totalStock += stock;
        totalAssetValue += stock * costPrice;

        if (stock <= 0) {
          outOfStockCount++;
        } else if (stock <= minStock) {
          lowStockCount++;
        } else {
          safeCount++;
        }
      });

      const totalItems = products.length;
      const healthScore = totalItems > 0 ? Math.round((safeCount / totalItems) * 100) : 100;

      overallTotalUnits += totalStock;
      overallTotalValuation += totalAssetValue;

      return {
        outletId: outlet.id,
        outletName: outlet.name,
        outletCode: outlet.code || '-',
        isPrimary: outlet.isMain,
        isMain: outlet.isMain,
        address: outlet.address || '-',
        totalItems,
        totalStock,
        totalAssetValue,
        safeCount,
        lowStockCount,
        outOfStockCount,
        healthScore,
      };
    });

    const matrix = products.map((prod) => {
      let totalConsolidatedStock = 0;
      const branchStocks: Record<
        string,
        {
          stock: number;
          minStock: number;
          status: 'AMAN' | 'MENIPIS' | 'HABIS';
          shelfLocation?: string;
        }
      > = {};

      const emptyBranches: string[] = [];
      const stockedBranches: { name: string; stock: number }[] = [];

      outlets.forEach((outlet) => {
        const os = stockMap.get(`${outlet.id}_${prod.id}`);
        const stock = os ? Number(os.stock || 0) : 0;
        const minStock = os ? Number(os.minStock || 5) : 5;
        let status: 'AMAN' | 'MENIPIS' | 'HABIS' = 'AMAN';
        if (stock <= 0) status = 'HABIS';
        else if (stock <= minStock) status = 'MENIPIS';

        totalConsolidatedStock += stock;

        branchStocks[outlet.id] = {
          stock,
          minStock,
          status,
          shelfLocation: os?.shelfLocation || undefined,
        };

        if (stock <= 0) {
          emptyBranches.push(outlet.name);
        } else if (stock > minStock) {
          stockedBranches.push({ name: outlet.name, stock });
        }
      });

      const hasDisparity =
        outlets.length > 1 && emptyBranches.length > 0 && stockedBranches.length > 0;
      if (hasDisparity) criticalDisparitiesCount++;

      const disparityDetails: string[] = [];
      if (hasDisparity) {
        disparityDetails.push(`Habis di: ${emptyBranches.join(', ')}`);
        disparityDetails.push(
          `Tersedia di: ${stockedBranches.map((sb) => `${sb.name} (${sb.stock} ${prod.unit || 'Pcs'})`).join(', ')}`
        );
      }

      return {
        productId: prod.id,
        sku: prod.sku || '-',
        name: prod.name,
        category: prod.category?.name || 'Umum',
        categoryId: prod.categoryId,
        price: Number(prod.price || 0),
        costPrice: Number(prod.costPrice || 0),
        unit: prod.unit || 'Pcs',
        totalConsolidatedStock,
        branchStocks,
        hasDisparity,
        disparityDetails,
      };
    });

    return {
      tenantId,
      generatedAt: new Date().toISOString(),
      outlets: outlets.map((o) => ({
        id: o.id,
        name: o.name,
        code: o.code || '-',
        isPrimary: o.isMain,
        isMain: o.isMain,
        address: o.address || '-',
      })),
      branchSummaries,
      overallStats: {
        totalBranches: outlets.length,
        totalSkus: products.length,
        totalUnits: overallTotalUnits,
        totalAssetValuation: overallTotalValuation,
        criticalDisparitiesCount,
      },
      matrix,
    };
  }

  // ===========================================================================
  // 9. Batch Excel Stock Import (Admin Gudang & Owner)
  // ===========================================================================
  async importStockItemsFromExcel(
    tenantId: string,
    userId: string,
    userName: string,
    dto: ImportStockExcelDto
  ) {
    if (!dto.outletId) {
      throw new BadRequestException('ID cabang tujuan wajib ditentukan untuk impor stok.');
    }

    const outlet = await this.outletRepo.findOne({
      where: { id: dto.outletId, tenantId },
    });

    if (!outlet) {
      throw new NotFoundException('Cabang tujuan impor tidak ditemukan.');
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Daftar baris data impor kosong.');
    }

    let createdCount = 0;
    let updatedCount = 0;
    const errors: string[] = [];

    const categories = await this.categoryRepo.find({ where: { tenantId } });
    const categoryMap = new Map<string, PosCategory>();
    categories.forEach((c) => {
      categoryMap.set(c.name.trim().toLowerCase(), c);
    });

    for (let i = 0; i < dto.items.length; i++) {
      const row = dto.items[i];
      const rowNumber = i + 1;

      if (!row.name || row.name.trim() === '') {
        errors.push(`Baris ${rowNumber}: Nama produk tidak boleh kosong.`);
        continue;
      }

      try {
        let categoryId: string | undefined = undefined;
        if (row.category && row.category.trim() !== '') {
          const catKey = row.category.trim().toLowerCase();
          let cat = categoryMap.get(catKey);
          if (!cat) {
            const catCode = `CAT-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 89 + 10)}`;
            cat = this.categoryRepo.create({
              tenantId,
              name: row.category.trim(),
              code: catCode,
              isActive: true,
            });
            cat = await this.categoryRepo.save(cat);
            categoryMap.set(catKey, cat);
          }
          categoryId = cat.id;
        }

        let product: PosProduct | null = null;
        if (row.sku && row.sku.trim() !== '') {
          product = await this.productRepo.findOne({
            where: { tenantId, sku: row.sku.trim() },
          });
        }
        if (!product) {
          product = await this.productRepo.findOne({
            where: { tenantId, name: row.name.trim() },
          });
        }

        const incomingStock = Math.max(0, Number(row.stock || 0));
        const incomingPrice = Number(row.price || 0);
        const incomingCostPrice = Number(row.costPrice || 0);
        const incomingMinStock = row.minStock !== undefined ? Number(row.minStock) : 5;
        const incomingUnit = row.unit?.trim() || 'Pcs';

        if (product) {
          if (dto.mode === 'CREATE_ONLY') {
            errors.push(`Baris ${rowNumber}: Produk "${row.name}" (${row.sku || 'No SKU'}) sudah ada dan dilewati.`);
            continue;
          }

          if (incomingPrice > 0) product.price = incomingPrice;
          if (incomingCostPrice > 0) product.costPrice = incomingCostPrice;
          if (incomingUnit) product.unit = incomingUnit;
          if (categoryId && !product.categoryId) product.categoryId = categoryId;
          await this.productRepo.save(product);

          const outletStock = await this.getOrCreateOutletStock(tenantId, dto.outletId, product.id);
          const previousStock = Number(outletStock.stock || 0);
          outletStock.stock = incomingStock;
          outletStock.minStock = incomingMinStock;
          if (incomingCostPrice > 0) outletStock.costPrice = incomingCostPrice;
          if (row.shelfLocation) outletStock.shelfLocation = row.shelfLocation.trim();
          await this.outletStockRepo.save(outletStock);

          await this.syncAggregateProductStock(tenantId, product.id);

          const movement = this.movementRepo.create({
            tenantId,
            outletId: dto.outletId,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            type: incomingStock >= previousStock ? 'IN' : 'OUT',
            quantity: Math.abs(incomingStock - previousStock),
            previousStock,
            currentStock: incomingStock,
            reason: 'INITIAL_IMPORT',
            notes: `Impor Excel: Penyesuaian stok (${outlet.name}) oleh ${userName}`,
            createdById: userId,
            createdByName: userName,
          });
          await this.movementRepo.save(movement);

          updatedCount++;
        } else {
          const autoSku =
            row.sku?.trim() ||
            `PRD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 899 + 100)}`;
          const newProduct = this.productRepo.create({
            tenantId,
            sku: autoSku,
            name: row.name.trim(),
            price: incomingPrice,
            costPrice: incomingCostPrice,
            stock: incomingStock,
            unit: incomingUnit,
            categoryId,
            isActive: true,
          });
          const savedProduct = await this.productRepo.save(newProduct);

          const outletStock = this.outletStockRepo.create({
            tenantId,
            outletId: dto.outletId,
            productId: savedProduct.id,
            stock: incomingStock,
            minStock: incomingMinStock,
            costPrice: incomingCostPrice,
            shelfLocation: row.shelfLocation?.trim() || undefined,
          });
          await this.outletStockRepo.save(outletStock);

          await this.syncAggregateProductStock(tenantId, savedProduct.id);

          const movement = this.movementRepo.create({
            tenantId,
            outletId: dto.outletId,
            productId: savedProduct.id,
            productName: savedProduct.name,
            sku: savedProduct.sku,
            type: 'IN',
            quantity: incomingStock,
            previousStock: 0,
            currentStock: incomingStock,
            reason: 'INITIAL_IMPORT',
            notes: `Impor Excel: Pendaftaran produk baru (${outlet.name}) oleh ${userName}`,
            createdById: userId,
            createdByName: userName,
          });
          await this.movementRepo.save(movement);

          createdCount++;
        }
      } catch (rowErr: any) {
        errors.push(`Baris ${rowNumber} (${row.name}): Gagal diproses (${rowErr.message})`);
      }
    }

    // Cross-Module Auto-Sync: Record total imported initial asset stock into CashDigi ledger
    if (createdCount > 0 || updatedCount > 0) {
      try {
        let totalAssetImported = 0;
        let countImported = 0;
        for (const row of dto.items) {
          const qty = Math.max(0, Number(row.stock || 0));
          const unitCost = Number(row.costPrice || row.price || 0);
          if (qty > 0 && unitCost > 0) {
            totalAssetImported += qty * unitCost;
            countImported++;
          }
        }

        if (totalAssetImported > 0) {
          this.eventEmitter.emit('stock.initial_valued', {
            tenantId,
            outletId: dto.outletId,
            totalAssetValue: totalAssetImported,
            productCount: countImported,
            createdById: userId,
            createdByName: userName,
          });
        }
      } catch (evtErr: any) {
        this.logger.warn(`Failed to emit stock.initial_valued after excel import: ${evtErr.message}`);
      }
    }

    return {
      success: true,
      message: `Impor Excel selesai. ${createdCount} produk baru berhasil didaftarkan, ${updatedCount} stok diperbarui.`,
      totalProcessed: dto.items.length,
      createdCount,
      updatedCount,
      errors,
    };
  }

  // ===========================================================================
  // 10. Product Movement Analysis (Fast, Slow & Dead Stock)
  // ===========================================================================
  async getProductMovementAnalysis(tenantId: string, outletId?: string) {
    const products = await this.productRepo.find({
      where: { tenantId, isActive: true },
      relations: ['category'],
      order: { name: 'ASC' },
    });

    const isConsolidated = !outletId || outletId === 'ALL';

    // Retrieve stocks mapped by productId
    const stockMap = new Map<string, number>();
    if (!isConsolidated) {
      const outletStocks = await this.outletStockRepo.find({
        where: { tenantId, outletId },
      });
      outletStocks.forEach((os) => stockMap.set(os.productId, Number(os.stock || 0)));
    } else {
      const allStocks = await this.outletStockRepo.find({ where: { tenantId } });
      allStocks.forEach((os) => {
        const cur = stockMap.get(os.productId) || 0;
        stockMap.set(os.productId, cur + Number(os.stock || 0));
      });
    }

    // Retrieve sales / outbound movement aggregate
    const moveQuery = this.movementRepo
      .createQueryBuilder('m')
      .select('m.productId', 'productId')
      .addSelect('SUM(m.quantity)', 'totalSold')
      .addSelect('MAX(m.createdAt)', 'lastMovedAt')
      .where('m.tenantId = :tenantId', { tenantId })
      .andWhere("m.type = 'OUT'");

    if (!isConsolidated) {
      moveQuery.andWhere('m.outletId = :outletId', { outletId });
    }

    const moveResults = await moveQuery.groupBy('m.productId').getRawMany();
    const moveMap = new Map<string, { totalSold: number; lastMovedAt: Date }>();
    moveResults.forEach((r) => {
      moveMap.set(r.productId, {
        totalSold: Number(r.totalSold || 0),
        lastMovedAt: r.lastMovedAt,
      });
    });

    // Classify products
    const items = products.map((prod) => {
      const stock = stockMap.has(prod.id) ? (stockMap.get(prod.id) || 0) : Number(prod.stock || 0);
      const move = moveMap.get(prod.id);
      const totalSold = move?.totalSold || 0;
      const lastMovedAt = move?.lastMovedAt || null;
      const costPrice = Number(prod.costPrice || (Number(prod.price) * 0.7) || 0);
      const stockValue = stock * costPrice;

      let classification: 'FAST_MOVING' | 'SLOW_MOVING' | 'DEAD_STOCK' | 'UNSOLD_NO_STOCK';
      let classificationLabel: string;
      let reason: string;
      let recommendation: string;

      if (stock > 0 && totalSold === 0) {
        classification = 'DEAD_STOCK';
        classificationLabel = 'Barang Mati / Tidak Laku';
        reason = 'Memiliki stok fisik di gudang tetapi belum pernah ada penjualan/pergerakan keluar.';
        recommendation = 'Adakan promo diskon cuci gudang (flash sale), bundling produk terlaris, atau alihkan ke cabang yang lebih prospektif.';
      } else if (totalSold >= 10) {
        classification = 'FAST_MOVING';
        classificationLabel = 'Paling Laku (Fast-Moving)';
        reason = 'Perputaran cepat dengan volume penjualan tinggi.';
        recommendation = 'Pantau batas minimum stok (safety stock) dan lakukan Purchase Order rutin ke supplier agar tidak kehabisan stok.';
      } else if (totalSold > 0 && totalSold < 10) {
        classification = 'SLOW_MOVING';
        classificationLabel = 'Kurang Laku (Slow-Moving)';
        reason = 'Perputaran lambat dengan penjualan rendah dalam rentang waktu operasional.';
        recommendation = 'Posisikan di area display strategis kasir, berikan insentif staf penjualan, atau terapkan diskon bertahap.';
      } else {
        classification = 'UNSOLD_NO_STOCK';
        classificationLabel = 'Belum Ada Penjualan & Stok Habis';
        reason = 'Tidak memiliki stok fisik dan belum ada catatan pergerakan penjualan.';
        recommendation = 'Evaluasi apakah produk ini masih relevan untuk di-restock.';
      }

      return {
        id: prod.id,
        name: prod.name,
        sku: prod.sku,
        category: prod.category?.name || 'Umum',
        price: Number(prod.price),
        costPrice,
        stock,
        stockValue,
        totalSold,
        lastMovedAt,
        classification,
        classificationLabel,
        reason,
        recommendation,
      };
    });

    const fastMovingCount = items.filter((i) => i.classification === 'FAST_MOVING').length;
    const slowMovingCount = items.filter((i) => i.classification === 'SLOW_MOVING').length;
    const deadStockCount = items.filter((i) => i.classification === 'DEAD_STOCK').length;
    const deadStockCapital = items
      .filter((i) => i.classification === 'DEAD_STOCK')
      .reduce((sum, i) => sum + i.stockValue, 0);
    const totalStockCapital = items.reduce((sum, i) => sum + i.stockValue, 0);
    const deadStockPercentage =
      totalStockCapital > 0 ? Math.round((deadStockCapital / totalStockCapital) * 100) : 0;

    return {
      summary: {
        totalProducts: items.length,
        fastMovingCount,
        slowMovingCount,
        deadStockCount,
        deadStockCapital,
        totalStockCapital,
        deadStockPercentage,
      },
      items,
    };
  }

  // ===========================================================================
  // 11. Purchase Order Delivery SLA & Performance Analysis
  // ===========================================================================
  async getPurchaseOrderDeliveryPerformance(tenantId: string) {
    const orders = await this.poRepo.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });

    const now = new Date();

    const evaluatedOrders = orders.map((po) => {
      const orderDate = po.orderDate ? new Date(po.orderDate) : new Date(po.createdAt);
      const expectedDate = po.expectedDate ? new Date(po.expectedDate) : null;
      const receivedDate = po.receivedDate ? new Date(po.receivedDate) : null;

      let deliveryStatus: 'ON_TIME' | 'LATE' | 'OVERDUE' | 'ON_SCHEDULE' | 'DRAFT' | 'CANCELLED';
      let statusLabel: string;
      let delayDays = 0;

      if (po.status === 'CANCELLED') {
        deliveryStatus = 'CANCELLED';
        statusLabel = 'Dibatalkan';
      } else if (po.status === 'DRAFT') {
        deliveryStatus = 'DRAFT';
        statusLabel = 'Draft PO';
      } else if (po.status === 'RECEIVED') {
        if (expectedDate && receivedDate) {
          const expTime = new Date(expectedDate.toISOString().split('T')[0]).getTime();
          const recTime = new Date(receivedDate.toISOString().split('T')[0]).getTime();
          delayDays = Math.round((recTime - expTime) / (1000 * 60 * 60 * 24));

          if (delayDays <= 0) {
            deliveryStatus = 'ON_TIME';
            statusLabel = delayDays === 0 ? 'Tepat Waktu' : `Lebih Cepat ${Math.abs(delayDays)} Hari`;
          } else {
            deliveryStatus = 'LATE';
            statusLabel = `Terlambat ${delayDays} Hari`;
          }
        } else {
          deliveryStatus = 'ON_TIME';
          statusLabel = 'Diterima';
        }
      } else if (po.status === 'ORDERED') {
        if (expectedDate) {
          const expTime = new Date(expectedDate.toISOString().split('T')[0]).getTime();
          const curTime = new Date(now.toISOString().split('T')[0]).getTime();
          delayDays = Math.round((curTime - expTime) / (1000 * 60 * 60 * 24));

          if (delayDays > 0) {
            deliveryStatus = 'OVERDUE';
            statusLabel = `Lewat Jadwal (${delayDays} Hari Terlambat)`;
          } else {
            deliveryStatus = 'ON_SCHEDULE';
            statusLabel = delayDays === 0 ? 'Tiba Hari Ini' : `Sesuai Jadwal (Sisa ${Math.abs(delayDays)} Hari)`;
          }
        } else {
          deliveryStatus = 'ON_SCHEDULE';
          statusLabel = 'Sedang Dikirim';
        }
      } else {
        deliveryStatus = 'ON_SCHEDULE';
        statusLabel = po.status;
      }

      return {
        id: po.id,
        poNumber: po.poNumber,
        supplierId: po.supplierId,
        supplierName: po.supplierName,
        outletId: po.outletId,
        outletName: po.outletName,
        status: po.status,
        totalAmount: Number(po.totalAmount || 0),
        orderDate,
        expectedDate,
        receivedDate,
        deliveryStatus,
        statusLabel,
        delayDays: Math.max(0, delayDays),
      };
    });

    // Supplier SLA Scorecard Aggregation
    const supplierMap = new Map<
      string,
      {
        supplierId: string;
        supplierName: string;
        totalOrders: number;
        onTimeCount: number;
        lateCount: number;
        overdueCount: number;
        totalSpend: number;
      }
    >();

    evaluatedOrders.forEach((o) => {
      const sId = o.supplierId || o.supplierName;
      if (!supplierMap.has(sId)) {
        supplierMap.set(sId, {
          supplierId: o.supplierId,
          supplierName: o.supplierName,
          totalOrders: 0,
          onTimeCount: 0,
          lateCount: 0,
          overdueCount: 0,
          totalSpend: 0,
        });
      }
      const entry = supplierMap.get(sId)!;
      entry.totalOrders++;
      entry.totalSpend += o.totalAmount;
      if (o.deliveryStatus === 'ON_TIME') entry.onTimeCount++;
      if (o.deliveryStatus === 'LATE') entry.lateCount++;
      if (o.deliveryStatus === 'OVERDUE') entry.overdueCount++;
    });

    const supplierSLA = Array.from(supplierMap.values()).map((s) => {
      const completed = s.onTimeCount + s.lateCount + s.overdueCount;
      const onTimeRate = completed > 0 ? Math.round((s.onTimeCount / completed) * 100) : 100;
      return {
        ...s,
        onTimeRate,
        reliabilityScore: onTimeRate >= 90 ? 'EXCELLENT' : onTimeRate >= 70 ? 'GOOD' : 'POOR',
      };
    });

    const onTimeCount = evaluatedOrders.filter((o) => o.deliveryStatus === 'ON_TIME').length;
    const lateCount = evaluatedOrders.filter((o) => o.deliveryStatus === 'LATE').length;
    const overdueCount = evaluatedOrders.filter((o) => o.deliveryStatus === 'OVERDUE').length;
    const onScheduleCount = evaluatedOrders.filter((o) => o.deliveryStatus === 'ON_SCHEDULE').length;
    const totalActivePOs = onTimeCount + lateCount + overdueCount;
    const overallOnTimeRate = totalActivePOs > 0 ? Math.round((onTimeCount / totalActivePOs) * 100) : 100;

    return {
      summary: {
        totalPOs: evaluatedOrders.length,
        onTimeCount,
        lateCount,
        overdueCount,
        onScheduleCount,
        overallOnTimeRate,
      },
      supplierSLA,
      orders: evaluatedOrders,
    };
  }
}
