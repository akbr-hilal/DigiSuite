import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, IsNull, In } from 'typeorm';
import * as XLSX from 'xlsx';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PosCategory } from '../../core/database/entities/tenant/pos-category.entity';
import { PosProduct } from '../../core/database/entities/tenant/pos-product.entity';
import { PosCustomer } from '../../core/database/entities/tenant/pos-customer.entity';
import { PosShiftLog } from '../../core/database/entities/tenant/pos-shift-log.entity';
import { PosOrder } from '../../core/database/entities/tenant/pos-order.entity';
import { PosOrderItem } from '../../core/database/entities/tenant/pos-order-item.entity';
import { User } from '../../core/database/entities/iam/user.entity';
import { Tenant } from '../../core/database/entities/tenant/tenant.entity';
import { PosPromo } from '../../core/database/entities/tenant/pos-promo.entity';
import { PosTable } from '../../core/database/entities/tenant/pos-table.entity';
import { PosDebt } from '../../core/database/entities/tenant/pos-debt.entity';
import { PosDebtPayment } from '../../core/database/entities/tenant/pos-debt-payment.entity';
import { PosModifierGroup } from '../../core/database/entities/tenant/pos-modifier-group.entity';
import { PosModifierOption } from '../../core/database/entities/tenant/pos-modifier-option.entity';
import { OutletStock } from '../../core/database/entities/tenant/outlet-stock.entity';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { CashDigiTransaction } from '../../core/database/entities/tenant/cashdigi-transaction.entity';
import { OrderCompletedEvent } from '../../core/event-bus/events/order-completed.event';
import { OrderVoidedEvent } from '../../core/event-bus/events/order-voided.event';
import { DebtPaymentEvent } from '../../core/event-bus/events/debt-payment.event';
import { CreatePosCategoryDto, UpdatePosCategoryDto } from './dto/create-pos-category.dto';
import { CreatePosProductDto, UpdatePosProductDto } from './dto/create-pos-product.dto';
import { CreatePosCustomerDto } from './dto/create-pos-customer.dto';
import { OpenPosShiftDto, ClosePosShiftDto } from './dto/create-pos-shift.dto';
import { CreatePosOrderDto } from './dto/create-pos-order.dto';
import { CreatePosModifierGroupDto, UpdatePosModifierGroupDto } from './dto/create-pos-modifier.dto';

@Injectable()
export class DigiPosService {
  constructor(
    @InjectRepository(PosCategory)
    private readonly categoryRepo: Repository<PosCategory>,

    @InjectRepository(PosProduct)
    private readonly productRepo: Repository<PosProduct>,

    @InjectRepository(PosCustomer)
    private readonly customerRepo: Repository<PosCustomer>,

    @InjectRepository(PosShiftLog)
    private readonly shiftRepo: Repository<PosShiftLog>,

    @InjectRepository(PosOrder)
    private readonly orderRepo: Repository<PosOrder>,

    @InjectRepository(PosOrderItem)
    private readonly orderItemRepo: Repository<PosOrderItem>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,

    @InjectRepository(PosPromo)
    private readonly promoRepo: Repository<PosPromo>,

    @InjectRepository(PosTable)
    private readonly tableRepo: Repository<PosTable>,

    @InjectRepository(PosDebt)
    private readonly debtRepo: Repository<PosDebt>,

    @InjectRepository(PosDebtPayment)
    private readonly debtPaymentRepo: Repository<PosDebtPayment>,

    @InjectRepository(PosModifierGroup)
    private readonly modifierGroupRepo: Repository<PosModifierGroup>,

    @InjectRepository(PosModifierOption)
    private readonly modifierOptionRepo: Repository<PosModifierOption>,

    @InjectRepository(OutletStock)
    private readonly outletStockRepo: Repository<OutletStock>,

    @InjectRepository(Outlet)
    private readonly outletRepo: Repository<Outlet>,

    @InjectRepository(CashDigiTransaction)
    private readonly cashDigiRepo: Repository<CashDigiTransaction>,

    private readonly eventEmitter: EventEmitter2,
  ) { }

  /**
   * Helper: Get or initialize OutletStock record for a specific (tenantId, outletId, productId)
   */
  private async getOrCreateOutletStock(
    tenantId: string,
    outletId: string,
    productId: string,
    initialStock = 0,
    costPrice = 0,
  ): Promise<OutletStock> {
    let outletStock = await this.outletStockRepo.findOne({
      where: { tenantId, outletId, productId },
    });

    if (!outletStock) {
      outletStock = this.outletStockRepo.create({
        tenantId,
        outletId,
        productId,
        stock: initialStock,
        minStock: 5,
        costPrice,
      });
      outletStock = await this.outletStockRepo.save(outletStock);
    }

    return outletStock;
  }

  /**
   * Helper: Synchronize total aggregate stock in PosProduct table
   */
  private async syncAggregateProductStock(tenantId: string, productId: string) {
    const outletStocks = await this.outletStockRepo.find({
      where: { tenantId, productId },
    });
    const totalStock = outletStocks.reduce((sum, os) => sum + Number(os.stock || 0), 0);
    await this.productRepo.update({ id: productId, tenantId }, { stock: totalStock });
  }

  /**
   * Helper to format cashier name so emails are replaced with real user names
   */
  private async formatCashierName(userId?: string, rawName?: string): Promise<string> {
    if (userId) {
      const user = await this.userRepo.findOne({ where: { id: userId } });
      if (user && user.name && !user.name.includes('@')) {
        return user.name;
      }
    }
    if (rawName && !rawName.includes('@')) {
      return rawName;
    }
    if (rawName && rawName.includes('@')) {
      const prefix = rawName.split('@')[0].replace(/[._-]/g, ' ');
      return prefix
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
    return 'Akbar';
  }

  // ---------------------------------------------------------------------------
  // DASHBOARD & ANALYTICS
  // ---------------------------------------------------------------------------
  async getDashboard(tenantId: string, outletId?: string) {
    const whereOrder: any = { tenantId };
    if (outletId) whereOrder.outletId = outletId;

    const rawOrders = await this.orderRepo.find({
      where: whereOrder,
      order: { createdAt: 'DESC' },
      take: 10,
    });

    const orders = await Promise.all(
      rawOrders.map(async (ord) => ({
        ...ord,
        cashierName: await this.formatCashierName(ord.createdById, ord.createdByName),
        createdByName: await this.formatCashierName(ord.createdById, ord.createdByName),
      }))
    );

    const totalOmset = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const totalOrders = await this.orderRepo.count({ where: whereOrder });
    const totalProducts = await this.productRepo.count({ where: { tenantId, isActive: true } });
    const totalCustomers = await this.customerRepo.count({ where: { tenantId } });

    return {
      totalOmset,
      totalOrders,
      totalProducts,
      totalCustomers,
      recentOrders: orders,
    };
  }

  /**
   * Consolidated Executive Overview across all outlets
   * Used when activeOutlet is 'ALL' in DigiPoS Terminal
   */
  async getConsolidatedOverview(tenantId: string) {
    const outlets = await this.outletRepo.find({
      where: { tenantId, isActive: true },
      order: { isMain: 'DESC', name: 'ASC' },
    });

    const outletMap = new Map<string, Outlet>();
    outlets.forEach((o) => outletMap.set(o.id, o));

    // 1. Active Shift status per outlet
    const activeShifts = await Promise.all(
      outlets.map(async (outlet) => {
        const shift = await this.shiftRepo.findOne({
          where: { tenantId, outletId: outlet.id, status: 'OPEN' },
          order: { openedAt: 'DESC' },
        });

        if (shift) {
          const cashierName = await this.formatCashierName(shift.cashierId, shift.cashierName);
          const shiftOrders = await this.orderRepo.find({
            where: { shiftId: shift.id, tenantId },
          });
          const totalTransactions = shiftOrders.length;
          const totalSales = shiftOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

          return {
            outletId: outlet.id,
            outletName: outlet.name,
            outletCode: outlet.code,
            isMain: outlet.isMain,
            hasActiveShift: true,
            shiftId: shift.id,
            cashierName,
            openedAt: shift.openedAt,
            initialCash: Number(shift.startingCash || 0),
            expectedCash: Number(shift.expectedCash || 0),
            totalTransactions,
            totalSales,
          };
        }

        return {
          outletId: outlet.id,
          outletName: outlet.name,
          outletCode: outlet.code,
          isMain: outlet.isMain,
          hasActiveShift: false,
          shiftId: null,
          cashierName: null,
          openedAt: null,
          initialCash: 0,
          expectedCash: 0,
          totalTransactions: 0,
          totalSales: 0,
        };
      }),
    );

    // 2. Sales by Outlet breakdown
    const salesRaw = await this.orderRepo
      .createQueryBuilder('order')
      .select('order.outletId', 'outletId')
      .addSelect('COUNT(order.id)', 'orderCount')
      .addSelect('COALESCE(SUM(order.totalAmount), 0)', 'totalRevenue')
      .where('order.tenantId = :tenantId', { tenantId })
      .andWhere("order.orderStatus != 'VOID'")
      .groupBy('order.outletId')
      .getRawMany();

    const salesByOutlet = outlets.map((outlet) => {
      const match = salesRaw.find((s) => s.outletId === outlet.id);
      const totalRevenue = match ? Number(match.totalRevenue || 0) : 0;
      const orderCount = match ? Number(match.orderCount || 0) : 0;
      const avgBasket = orderCount > 0 ? Math.round(totalRevenue / orderCount) : 0;
      return {
        outletId: outlet.id,
        outletName: outlet.name,
        outletCode: outlet.code,
        isMain: outlet.isMain,
        totalRevenue,
        orderCount,
        avgBasket,
      };
    });

    // 3. Top Products (Paling Laku) across all outlets
    const topProductsRaw = await this.orderItemRepo
      .createQueryBuilder('item')
      .innerJoin('item.order', 'order')
      .select('item.productId', 'productId')
      .addSelect('item.productName', 'productName')
      .addSelect('SUM(item.quantity)', 'totalSold')
      .addSelect('COALESCE(SUM(item.subtotal), 0)', 'totalRevenue')
      .where('order.tenantId = :tenantId', { tenantId })
      .andWhere("order.orderStatus != 'VOID'")
      .groupBy('item.productId')
      .addGroupBy('item.productName')
      .orderBy('SUM(item.quantity)', 'DESC')
      .take(10)
      .getRawMany();

    const topProducts = topProductsRaw.map((p) => ({
      productId: p.productId,
      productName: p.productName || 'Produk',
      totalSold: Number(p.totalSold || 0),
      totalRevenue: Number(p.totalRevenue || 0),
    }));

    // 4. Top Customers (Sering Belanja)
    const topCustRaw = await this.orderRepo
      .createQueryBuilder('order')
      .select('order.customerName', 'customerName')
      .addSelect('order.customerId', 'customerId')
      .addSelect('COUNT(order.id)', 'orderCount')
      .addSelect('COALESCE(SUM(order.totalAmount), 0)', 'totalSpent')
      .where('order.tenantId = :tenantId', { tenantId })
      .andWhere("order.orderStatus != 'VOID'")
      .andWhere("order.customerName IS NOT NULL AND order.customerName != '' AND order.customerName != 'Pelanggan Umum'")
      .groupBy('order.customerId')
      .addGroupBy('order.customerName')
      .orderBy('COUNT(order.id)', 'DESC')
      .take(10)
      .getRawMany();

    const topCustomers = topCustRaw.map((c) => ({
      customerId: c.customerId,
      customerName: c.customerName,
      orderCount: Number(c.orderCount || 0),
      totalSpent: Number(c.totalSpent || 0),
    }));

    // 5. Recent Orders with items and outlet info
    const rawOrders = await this.orderRepo.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
      take: 20,
      relations: ['items'],
    });

    const recentOrders = await Promise.all(
      rawOrders.map(async (ord) => {
        const outlet = outletMap.get(ord.outletId);
        return {
          ...ord,
          outletName: outlet ? outlet.name : 'Cabang Utama',
          cashierName: await this.formatCashierName(ord.createdById, ord.createdByName),
          createdByName: await this.formatCashierName(ord.createdById, ord.createdByName),
        };
      }),
    );

    const totalTenantRevenue = salesByOutlet.reduce((acc, curr) => acc + curr.totalRevenue, 0);
    const totalTenantOrders = salesByOutlet.reduce((acc, curr) => acc + curr.orderCount, 0);
    const activeShiftsCount = activeShifts.filter((s) => s.hasActiveShift).length;
    const totalProducts = await this.productRepo.count({ where: { tenantId, isActive: true } });
    const totalCustomers = await this.customerRepo.count({ where: { tenantId } });

    return {
      summary: {
        totalOutlets: outlets.length,
        activeShiftsCount,
        totalTenantRevenue,
        totalTenantOrders,
        totalProducts,
        totalCustomers,
      },
      activeShifts,
      salesByOutlet,
      topProducts,
      topCustomers,
      recentOrders,
    };
  }

  // ---------------------------------------------------------------------------
  // CATEGORIES CRUD
  // ---------------------------------------------------------------------------
  async getCategories(tenantId: string) {
    return this.categoryRepo.find({
      where: { tenantId, isActive: true },
      order: { name: 'ASC' },
    });
  }

  async createCategory(tenantId: string, dto: CreatePosCategoryDto) {
    const category = this.categoryRepo.create({
      tenantId,
      ...dto,
      code: dto.code ? dto.code.toUpperCase() : `CAT-${Date.now().toString().slice(-4)}`,
    });
    return this.categoryRepo.save(category);
  }

  async updateCategory(tenantId: string, id: string, dto: UpdatePosCategoryDto) {
    const cat = await this.categoryRepo.findOne({ where: { id, tenantId } });
    if (!cat) throw new NotFoundException('Kategori produk tidak ditemukan.');

    Object.assign(cat, dto);
    return this.categoryRepo.save(cat);
  }

  async deleteCategory(tenantId: string, id: string) {
    const cat = await this.categoryRepo.findOne({ where: { id, tenantId } });
    if (!cat) throw new NotFoundException('Kategori tidak ditemukan.');

    // Unlink products in this category
    await this.productRepo.update({ tenantId, categoryId: id }, { categoryId: null as any });

    await this.categoryRepo.remove(cat);
    return { success: true, message: `Kategori '${cat.name}' berhasil dihapus.` };
  }

  // ---------------------------------------------------------------------------
  // PRODUCTS CRUD (Synchronized with Multi-Branch OutletStock & Tenant Catalog)
  // ---------------------------------------------------------------------------
  async getProducts(tenantId: string, outletId?: string, categoryId?: string, onlyActive = false) {
    const qb = this.productRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'category')
      .leftJoinAndSelect('p.modifierGroups', 'modifierGroups')
      .leftJoinAndSelect('modifierGroups.options', 'options')
      .where('p.tenantId = :tenantId', { tenantId })
      .orderBy('p.name', 'ASC');

    if (onlyActive) {
      qb.andWhere('p.isActive = :isActive', { isActive: true });
    }

    if (categoryId && categoryId !== 'ALL') {
      qb.andWhere('p.categoryId = :categoryId', { categoryId });
    }

    const rawProducts = await qb.getMany();

    if (outletId && outletId !== 'ALL') {
      const outletStocks = await this.outletStockRepo.find({
        where: { tenantId, outletId },
      });
      const stockMap = new Map<string, number>();
      const minStockMap = new Map<string, number>();
      const costPriceMap = new Map<string, number>();
      const shelfLocationMap = new Map<string, string>();

      outletStocks.forEach((os) => {
        stockMap.set(os.productId, Number(os.stock || 0));
        minStockMap.set(os.productId, Number(os.minStock || 5));
        if (os.costPrice !== undefined && os.costPrice !== null) {
          costPriceMap.set(os.productId, Number(os.costPrice));
        }
        if (os.shelfLocation) {
          shelfLocationMap.set(os.productId, os.shelfLocation);
        }
      });

      return rawProducts.map((p) => {
        const stock = stockMap.get(p.id) ?? 0;
        const minStock = minStockMap.get(p.id) ?? 5;
        const costPrice = costPriceMap.get(p.id) ?? Number(p.costPrice || 0);
        const shelfLocation = shelfLocationMap.get(p.id) || undefined;

        return {
          ...p,
          stock,
          minStock,
          costPrice,
          shelfLocation,
          outletId,
        };
      });
    }

    // Tenant-wide view (outletId not specified or ALL): aggregate stock across outlets if available
    const allOutletStocks = await this.outletStockRepo.find({
      where: { tenantId },
    });

    if (allOutletStocks.length > 0) {
      const aggStockMap = new Map<string, number>();
      const firstShelfMap = new Map<string, string>();
      allOutletStocks.forEach((os) => {
        const current = aggStockMap.get(os.productId) || 0;
        aggStockMap.set(os.productId, current + Number(os.stock || 0));
        if (os.shelfLocation && !firstShelfMap.has(os.productId)) {
          firstShelfMap.set(os.productId, os.shelfLocation);
        }
      });

      return rawProducts.map((p) => {
        const aggStock = aggStockMap.has(p.id) ? aggStockMap.get(p.id)! : Number(p.stock || 0);
        return {
          ...p,
          stock: aggStock,
          shelfLocation: firstShelfMap.get(p.id) || undefined,
        };
      });
    }

    return rawProducts;
  }

  async createProduct(tenantId: string, dto: CreatePosProductDto) {
    let modifierGroups: PosModifierGroup[] = [];
    if (dto.modifierGroupIds && dto.modifierGroupIds.length > 0) {
      modifierGroups = await this.modifierGroupRepo.find({
        where: { tenantId, id: In(dto.modifierGroupIds) },
        relations: ['options'],
      });
    }

    const targetOutletId = dto.initialOutletId || dto.outletId;
    const initialStock = Number(dto.initialStock ?? dto.stock ?? 0);
    const minStock = Number(dto.minStock ?? 5);

    const product = this.productRepo.create({
      tenantId,
      sku: dto.sku ? dto.sku.toUpperCase() : `SKU-${Date.now().toString().slice(-6)}`,
      name: dto.name,
      categoryId: dto.categoryId,
      description: dto.description,
      price: Number(dto.price),
      costPrice: Number(dto.costPrice || 0),
      unit: dto.unit || 'Pcs',
      imageUrl: dto.imageUrl,
      outletId: null, // Master catalog belongs to tenant
      isActive: dto.isActive !== undefined ? dto.isActive : true,
      modifierGroups,
      stock: initialStock,
    });
    const savedProduct = await this.productRepo.save(product);

    // Initialize OutletStock for the creation outlet if specified
    if (targetOutletId) {
      const os = await this.getOrCreateOutletStock(
        tenantId,
        targetOutletId,
        savedProduct.id,
        initialStock,
        Number(dto.costPrice || 0),
      );
      if (dto.minStock !== undefined) {
        os.minStock = minStock;
      }
      if (dto.shelfLocation) {
        os.shelfLocation = dto.shelfLocation.trim();
      }
      await this.outletStockRepo.save(os);
    }

    // Auto-Sync to DigitaCash: Emit stock.initial_valued if product has initial stock and cost price
    const costPrice = Number(dto.costPrice || 0);
    if (initialStock > 0 && costPrice > 0) {
      this.eventEmitter.emit('stock.initial_valued', {
        tenantId,
        outletId: targetOutletId || undefined,
        totalAssetValue: initialStock * costPrice,
        productCount: 1,
        createdById: (dto as any).createdById,
        createdByName: (dto as any).createdByName,
      });
    }

    return savedProduct;
  }

  async updateProduct(tenantId: string, id: string, dto: UpdatePosProductDto) {
    const prod = await this.productRepo.findOne({
      where: { id, tenantId },
      relations: ['modifierGroups', 'modifierGroups.options'],
    });
    if (!prod) throw new NotFoundException('Produk tidak ditemukan.');

    if (dto.modifierGroupIds !== undefined) {
      if (dto.modifierGroupIds.length > 0) {
        prod.modifierGroups = await this.modifierGroupRepo.find({
          where: { tenantId, id: In(dto.modifierGroupIds) },
          relations: ['options'],
        });
      } else {
        prod.modifierGroups = [];
      }
    }

    const targetOutletId = dto.outletId;
    const { outletId, ...prodUpdates } = dto;

    Object.assign(prod, prodUpdates);
    const savedProd = await this.productRepo.save(prod);

    if (targetOutletId && (dto.stock !== undefined || dto.shelfLocation !== undefined || dto.minStock !== undefined)) {
      const outletStock = await this.getOrCreateOutletStock(
        tenantId,
        targetOutletId,
        id,
        Number(dto.stock ?? prod.stock ?? 0),
        Number(dto.costPrice ?? prod.costPrice ?? 0),
      );
      if (dto.stock !== undefined) outletStock.stock = Number(dto.stock);
      if (dto.costPrice !== undefined) outletStock.costPrice = Number(dto.costPrice);
      if (dto.minStock !== undefined) outletStock.minStock = Number(dto.minStock);
      if (dto.shelfLocation !== undefined) {
        outletStock.shelfLocation = dto.shelfLocation.trim() || (null as any);
      }
      await this.outletStockRepo.save(outletStock);
      await this.syncAggregateProductStock(tenantId, id);
    }

    return savedProd;
  }

  async deleteProduct(tenantId: string, id: string) {
    const prod = await this.productRepo.findOne({ where: { id, tenantId } });
    if (!prod) throw new NotFoundException('Produk tidak ditemukan.');

    // Also remove any outlet stocks for this product
    await this.outletStockRepo.delete({ tenantId, productId: id });

    await this.productRepo.remove(prod);
    return { success: true, message: `Produk '${prod.name}' berhasil dihapus.` };
  }

  // ---------------------------------------------------------------------------
  // MODIFIERS & VARIANTS CRUD
  // ---------------------------------------------------------------------------
  async getModifierGroups(tenantId: string) {
    return this.modifierGroupRepo.find({
      where: { tenantId },
      relations: ['options'],
      order: { createdAt: 'ASC' },
    });
  }

  async createModifierGroup(tenantId: string, dto: CreatePosModifierGroupDto) {
    const group = this.modifierGroupRepo.create({
      tenantId,
      name: dto.name,
      selectionType: dto.selectionType || 'SINGLE',
      isRequired: dto.isRequired ?? false,
      minSelect: dto.minSelect ?? 0,
      maxSelect: dto.maxSelect,
      isActive: true,
    });

    const savedGroup = await this.modifierGroupRepo.save(group);

    if (dto.options && dto.options.length > 0) {
      const options = dto.options.map((opt, idx) =>
        this.modifierOptionRepo.create({
          groupId: savedGroup.id,
          name: opt.name,
          priceDelta: Number(opt.priceDelta || 0),
          isDefault: opt.isDefault ?? false,
          sortOrder: opt.sortOrder ?? idx,
          isActive: opt.isActive ?? true,
        })
      );
      savedGroup.options = await this.modifierOptionRepo.save(options);
    } else {
      savedGroup.options = [];
    }

    return savedGroup;
  }

  async updateModifierGroup(tenantId: string, id: string, dto: UpdatePosModifierGroupDto) {
    const group = await this.modifierGroupRepo.findOne({
      where: { id, tenantId },
      relations: ['options'],
    });
    if (!group) throw new NotFoundException('Grup modifier tidak ditemukan.');

    if (dto.name !== undefined) group.name = dto.name;
    if (dto.selectionType !== undefined) group.selectionType = dto.selectionType;
    if (dto.isRequired !== undefined) group.isRequired = dto.isRequired;
    if (dto.minSelect !== undefined) group.minSelect = dto.minSelect;
    if (dto.maxSelect !== undefined) group.maxSelect = dto.maxSelect;
    if (dto.isActive !== undefined) group.isActive = dto.isActive;

    const savedGroup = await this.modifierGroupRepo.save(group);

    if (dto.options !== undefined) {
      await this.modifierOptionRepo.delete({ groupId: id });
      const options = dto.options.map((opt, idx) =>
        this.modifierOptionRepo.create({
          groupId: id,
          name: opt.name,
          priceDelta: Number(opt.priceDelta || 0),
          isDefault: opt.isDefault ?? false,
          sortOrder: opt.sortOrder ?? idx,
          isActive: opt.isActive ?? true,
        })
      );
      savedGroup.options = await this.modifierOptionRepo.save(options);
    }

    return savedGroup;
  }

  async deleteModifierGroup(tenantId: string, id: string) {
    const group = await this.modifierGroupRepo.findOne({ where: { id, tenantId } });
    if (!group) throw new NotFoundException('Grup modifier tidak ditemukan.');

    await this.modifierGroupRepo.remove(group);
    return { success: true, message: `Grup modifier '${group.name}' berhasil dihapus.` };
  }

  // ---------------------------------------------------------------------------
  // SHIFT KASIR CONTROL & HISTORY
  // ---------------------------------------------------------------------------
  /**
   * Helper to accurately aggregate sales by payment method including SPLIT orders
   */
  private calculateShiftOrdersSales(orders: PosOrder[]) {
    let totalCashSales = 0;
    let totalQrisSales = 0;
    let totalBankSales = 0;
    let totalDebtSales = 0;

    for (const o of orders) {
      if (o.paymentMethod === 'CASH') {
        totalCashSales += Number(o.totalAmount || 0);
      } else if (o.paymentMethod === 'QRIS') {
        totalQrisSales += Number(o.totalAmount || 0);
      } else if (o.paymentMethod === 'TRANSFER') {
        totalBankSales += Number(o.totalAmount || 0);
      } else if (o.paymentMethod === 'DEBT') {
        totalDebtSales += Number(o.totalAmount || 0);
      } else if (o.paymentMethod === 'SPLIT' && Array.isArray(o.splitPayments)) {
        for (const sp of o.splitPayments) {
          const spAmount = Number(sp.amount || 0);
          if (sp.method === 'CASH') totalCashSales += spAmount;
          else if (sp.method === 'QRIS') totalQrisSales += spAmount;
          else if (sp.method === 'TRANSFER') totalBankSales += spAmount;
          else if (sp.method === 'DEBT') totalDebtSales += spAmount;
        }
      }
    }

    const totalSales = totalCashSales + totalQrisSales + totalBankSales + totalDebtSales;
    return { totalCashSales, totalQrisSales, totalBankSales, totalDebtSales, totalSales };
  }

  async getActiveShift(tenantId: string, cashierId?: string, outletId?: string) {
    const where: any = { tenantId, status: 'OPEN' };
    if (cashierId) where.cashierId = cashierId;
    if (outletId) where.outletId = outletId;

    let shift = await this.shiftRepo.findOne({
      where,
      order: { openedAt: 'DESC' },
    });

    if (!shift) {
      const fallbackWhere: any = { tenantId, status: 'OPEN' };
      if (outletId) fallbackWhere.outletId = outletId;

      shift = await this.shiftRepo.findOne({
        where: fallbackWhere,
        order: { openedAt: 'DESC' },
      });
    }

    if (shift) {
      const orders = await this.orderRepo.find({
        where: { tenantId, shiftId: shift.id, orderStatus: 'COMPLETED' },
      });
      
      const { totalCashSales, totalQrisSales, totalBankSales, totalDebtSales, totalSales } =
        this.calculateShiftOrdersSales(orders);

      const expectedCash = Number(shift.startingCash || 0) + totalCashSales;
      const cleanCashierName = await this.formatCashierName(shift.cashierId, shift.cashierName);

      return {
        ...shift,
        cashierName: cleanCashierName,
        totalCashSales,
        totalQrisSales,
        totalBankSales,
        totalDebtSales,
        totalSales,
        totalOrdersCount: orders.length,
        expectedCash,
      };
    }

    return null;
  }

  async getShiftHistory(tenantId: string, outletId?: string) {
    const where: any = { tenantId };
    if (outletId) where.outletId = outletId;

    const shifts = await this.shiftRepo.find({
      where,
      order: { openedAt: 'DESC' },
      take: 50,
    });

    if (shifts.length === 0) {
      return [];
    }

    const shiftIds = shifts.map((s) => s.id);

    // 1. Batch fetch all completed orders for these 50 shifts in ONE single query
    const orders = await this.orderRepo.find({
      where: {
        tenantId,
        shiftId: In(shiftIds),
        orderStatus: 'COMPLETED',
      },
    });

    // Group orders by shiftId in memory
    const ordersByShift = new Map<string, PosOrder[]>();
    for (const ord of orders) {
      if (ord.shiftId) {
        const list = ordersByShift.get(ord.shiftId) || [];
        list.push(ord);
        ordersByShift.set(ord.shiftId, list);
      }
    }

    // 2. Batch fetch cashier user names in ONE query to avoid N+1 userRepo lookups
    const cashierUserIds = Array.from(
      new Set(shifts.map((s) => s.cashierId).filter((id): id is string => Boolean(id)))
    );

    const cashierMap = new Map<string, string>();
    if (cashierUserIds.length > 0) {
      const users = await this.userRepo.find({
        where: { id: In(cashierUserIds) },
        select: ['id', 'name'],
      });
      for (const u of users) {
        if (u.name && !u.name.includes('@')) {
          cashierMap.set(u.id, u.name);
        }
      }
    }

    const enrichedShifts = shifts.map((shift) => {
      const shiftOrders = ordersByShift.get(shift.id) || [];
      const { totalCashSales, totalQrisSales, totalBankSales, totalDebtSales, totalSales } =
        this.calculateShiftOrdersSales(shiftOrders);

      const expectedCash = Number(shift.startingCash || 0) + totalCashSales;

      // Resolve formatted cashier name efficiently from cache
      let formattedCashierName = cashierMap.get(shift.cashierId) || shift.cashierName;
      if (formattedCashierName && formattedCashierName.includes('@')) {
        const prefix = formattedCashierName.split('@')[0].replace(/[._-]/g, ' ');
        formattedCashierName = prefix
          .split(' ')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
      }

      return {
        ...shift,
        cashierName: formattedCashierName || 'Akbar',
        totalCashSales,
        totalQrisSales,
        totalBankSales,
        totalDebtSales,
        totalSales,
        totalOrdersCount: shiftOrders.length,
        expectedCash: shift.status === 'CLOSED' ? Number(shift.expectedCash || expectedCash) : expectedCash,
      };
    });

    return enrichedShifts;
  }

  async openShift(tenantId: string, cashierId: string, cashierName: string, dto: OpenPosShiftDto) {
    const activeShift = await this.shiftRepo.findOne({
      where: { tenantId, outletId: dto.outletId, status: 'OPEN' },
    });

    if (activeShift) {
      const activeName = await this.formatCashierName(activeShift.cashierId, activeShift.cashierName);
      throw new BadRequestException(`Shift kasir masih aktif oleh '${activeName}'. Silakan tutup shift terlebih dahulu.`);
    }

    const cleanCashierName = await this.formatCashierName(cashierId, cashierName);

    const shift = this.shiftRepo.create({
      tenantId,
      outletId: dto.outletId,
      cashierId,
      cashierName: cleanCashierName,
      startingCash: dto.startingCash,
      status: 'OPEN',
      openedAt: new Date(),
      notes: dto.notes,
    });

    return this.shiftRepo.save(shift);
  }

  async closeShift(tenantId: string, shiftId: string, dto: ClosePosShiftDto) {
    const shift = await this.shiftRepo.findOne({ where: { id: shiftId, tenantId } });
    if (!shift) throw new NotFoundException('Data shift kasir tidak ditemukan.');
    if (shift.status === 'CLOSED') throw new BadRequestException('Shift ini sudah ditutup sebelumnya.');

    const orders = await this.orderRepo.find({
      where: { tenantId, shiftId: shift.id, orderStatus: 'COMPLETED' },
    });
    
    const { totalCashSales } = this.calculateShiftOrdersSales(orders);

    const expectedCash = Number(shift.startingCash) + totalCashSales;
    const difference = Number(dto.actualCash) - expectedCash;

    shift.endingCash = dto.actualCash;
    shift.expectedCash = expectedCash;
    shift.difference = difference;
    shift.status = 'CLOSED';
    shift.closedAt = new Date();
    if (dto.notes) shift.notes = dto.notes;

    return this.shiftRepo.save(shift);
  }

  // ---------------------------------------------------------------------------
  // CUSTOMERS CRUD
  // ---------------------------------------------------------------------------
  async getCustomers(tenantId: string) {
    return this.customerRepo.find({
      where: { tenantId },
      order: { name: 'ASC' },
    });
  }

  async createCustomer(tenantId: string, dto: CreatePosCustomerDto) {
    const customer = this.customerRepo.create({
      tenantId,
      ...dto,
    });
    return this.customerRepo.save(customer);
  }

  // ---------------------------------------------------------------------------
  // ORDERS & POS TRANSACTIONS
  // ---------------------------------------------------------------------------
  async getOrders(tenantId: string, outletId?: string) {
    const where: any = { tenantId };
    if (outletId) where.outletId = outletId;

    const rawOrders = await this.orderRepo.find({
      where,
      order: { createdAt: 'DESC' },
      take: 50,
    });

    return Promise.all(
      rawOrders.map(async (o) => ({
        ...o,
        createdByName: await this.formatCashierName(o.createdById, o.createdByName),
      }))
    );
  }

  async createOrder(tenantId: string, userId: string, userName: string, dto: CreatePosOrderDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Keranjang belanja kasir tidak boleh kosong.');
    }

    if (!dto.outletId || dto.outletId === 'ALL' || !/^[0-9a-fA-F-]{36}$/.test(dto.outletId)) {
      throw new BadRequestException(
        'Transaksi kasir memerlukan pemilihan outlet/cabang spesifik. Silakan pilih salah satu cabang Anda melalui pengalih cabang di atas sebelum memproses pesanan.',
      );
    }

    // STRICT SHIFT ENFORCEMENT: Check for active OPEN shift for this outlet
    let targetShiftId = dto.shiftId;
    let activeShift = null;

    if (targetShiftId) {
      activeShift = await this.shiftRepo.findOne({
        where: { id: targetShiftId, tenantId, status: 'OPEN' },
      });
    }

    if (!activeShift) {
      activeShift = await this.shiftRepo.findOne({
        where: { tenantId, outletId: dto.outletId, status: 'OPEN' },
        order: { openedAt: 'DESC' },
      });
    }

    if (!activeShift) {
      throw new BadRequestException(
        'Transaksi kasir ditolak: Belum ada shift kasir yang dibuka untuk cabang ini. Silakan buka shift kasir terlebih dahulu di menu Shift Control.'
      );
    }

    targetShiftId = activeShift.id;

    // STRICT STOCK VALIDATION: Ensure all items have sufficient physical stock in this outlet
    const requestedQtyByProduct = new Map<string, { totalQty: number; name: string }>();
    for (const itemDto of dto.items) {
      if (itemDto.productId) {
        const current = requestedQtyByProduct.get(itemDto.productId) || { totalQty: 0, name: itemDto.productName || 'Produk' };
        current.totalQty += itemDto.quantity;
        if (itemDto.productName) current.name = itemDto.productName;
        requestedQtyByProduct.set(itemDto.productId, current);
      }
    }

    for (const [productId, req] of requestedQtyByProduct.entries()) {
      let availableStock = 0;
      if (dto.outletId) {
        const outletStock = await this.outletStockRepo.findOne({
          where: { tenantId, outletId: dto.outletId, productId },
        });
        availableStock = outletStock ? Number(outletStock.stock || 0) : 0;
      } else {
        const prod = await this.productRepo.findOne({ where: { id: productId, tenantId } });
        availableStock = prod ? Number(prod.stock || 0) : 0;
      }

      if (availableStock < req.totalQty) {
        throw new BadRequestException(
          `Transaksi ditolak: Stok produk '${req.name}' tidak mencukupi di cabang ini (Stok tersedia: ${availableStock}, diminta: ${req.totalQty}). Silakan sesuaikan jumlah pesanan atau lakukan restock.`
        );
      }
    }

    let subtotal = 0;
    const orderItems: PosOrderItem[] = [];

    for (const itemDto of dto.items) {
      const itemSubtotal = itemDto.price * itemDto.quantity;
      subtotal += itemSubtotal;

      const item = this.orderItemRepo.create({
        productId: itemDto.productId,
        productName: itemDto.productName,
        sku: itemDto.sku,
        price: itemDto.price,
        costPrice: itemDto.costPrice || 0,
        quantity: itemDto.quantity,
        subtotal: itemSubtotal,
        selectedModifiers: itemDto.selectedModifiers || null,
        notes: itemDto.notes || null,
      });

      orderItems.push(item);
    }

    const discountAmount = dto.discountAmount || 0;
    const serviceChargeAmount = dto.serviceChargeAmount || 0;
    const taxAmount = dto.taxAmount || 0;
    const totalAmount = subtotal - discountAmount + serviceChargeAmount + taxAmount;
    
    let cashAmount = Number(dto.cashAmount || 0);
    let changeAmount = Math.max(0, cashAmount - totalAmount);

    if (dto.paymentMethod === 'SPLIT') {
      if (!dto.splitPayments || !Array.isArray(dto.splitPayments) || dto.splitPayments.length === 0) {
        throw new BadRequestException('Rincian multi-pembayaran (split payments) harus diisi.');
      }

      // Tolak jika ada metode DEBT (Kasbon) di dalam split payment
      const hasDebt = dto.splitPayments.some((sp) => sp.method === 'DEBT');
      if (hasDebt) {
        throw new BadRequestException('Metode KASBON tidak dapat digunakan dalam Split Payment. Silakan gunakan metode Kasbon secara tunggal.');
      }

      // Filter entri yang bernilai > 0
      const validSplits = dto.splitPayments
        .map((sp) => ({ ...sp, amount: Number(sp.amount || 0) }))
        .filter((sp) => sp.amount > 0);

      const totalSplitPaid = validSplits.reduce((sum, sp) => sum + sp.amount, 0);
      if (totalSplitPaid < totalAmount) {
        throw new BadRequestException(
          `Total pembayaran split (Rp ${totalSplitPaid.toLocaleString('id-ID')}) kurang dari total tagihan (Rp ${totalAmount.toLocaleString('id-ID')}).`
        );
      }

      // Smart Single-Method Fallback jika hanya 1 metode yang terisi > 0
      if (validSplits.length === 1) {
        dto.paymentMethod = validSplits[0].method;
        dto.splitPayments = undefined;
        cashAmount = validSplits[0].method === 'CASH' ? validSplits[0].amount : totalAmount;
      } else {
        dto.splitPayments = validSplits;
        const splitCashEntry = validSplits.find((sp) => sp.method === 'CASH');
        cashAmount = splitCashEntry ? Number(splitCashEntry.amount || 0) : 0;
      }
      changeAmount = Math.max(0, cashAmount - totalAmount);
    }

    // Professional Order Invoice Number Generator: SLUGTENANT-DDMMYY-0001
    const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
    const rawSlug = tenant?.slug || tenant?.name || 'POS';
    const tenantSlug = rawSlug
      .toUpperCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^A-Z0-9\-]/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '');

    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);
    const ddmmyy = `${dd}${mm}${yy}`;

    const prefix = `${tenantSlug}-${ddmmyy}-`;

    const latestOrder = await this.orderRepo.findOne({
      where: {
        tenantId,
        orderNumber: Like(`${prefix}%`),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    let nextSeq = 1;
    if (latestOrder && latestOrder.orderNumber) {
      const parts = latestOrder.orderNumber.split('-');
      const lastSeqStr = parts[parts.length - 1];
      const lastSeqNum = parseInt(lastSeqStr, 10);
      if (!isNaN(lastSeqNum)) {
        nextSeq = lastSeqNum + 1;
      }
    }

    const seq = String(nextSeq).padStart(4, '0');
    const orderNumber = `${prefix}${seq}`;

    const cleanUserName = await this.formatCashierName(userId, userName);

    const order = this.orderRepo.create({
      orderNumber,
      tenantId,
      outletId: dto.outletId,
      shiftId: targetShiftId,
      customerId: dto.customerId,
      customerName: dto.customerName || 'Pelanggan Umum',
      tableId: (dto as any).tableId || null,
      tableName: (dto as any).tableName || null,
      orderType: (dto as any).orderType || 'DINE_IN',
      subtotal,
      discountAmount,
      serviceChargeAmount,
      taxAmount,
      totalAmount,
      cashAmount,
      changeAmount,
      paymentMethod: dto.paymentMethod,
      splitPayments: dto.splitPayments || null,
      paymentStatus: dto.paymentMethod === 'DEBT' ? 'PENDING' : 'PAID',
      orderStatus: 'COMPLETED',
      notes: dto.notes,
      createdById: userId,
      createdByName: cleanUserName,
      items: orderItems,
    });

    const savedOrder = await this.orderRepo.save(order);

    // Update Customer Total Spent / Debt
    if (dto.customerId) {
      const cust = await this.customerRepo.findOne({ where: { id: dto.customerId, tenantId } });
      if (cust) {
        cust.totalSpent = Number(cust.totalSpent || 0) + totalAmount;
        if (dto.paymentMethod === 'DEBT') {
          const dp = Number(dto.dpAmount || 0);
          const remaining = Math.max(0, totalAmount - dp);
          cust.totalDebt = Number(cust.totalDebt || 0) + remaining;
        }
        await this.customerRepo.save(cust);
      }
    }

    // If Payment Method is DEBT (Kasbon), create PosDebt record
    if (dto.paymentMethod === 'DEBT') {
      const dp = Number(dto.dpAmount || 0);
      const remaining = Math.max(0, totalAmount - dp);

      const debt = this.debtRepo.create({
        tenantId,
        outletId: dto.outletId,
        orderId: savedOrder.id,
        customerId: dto.customerId || 'UNKNOWN',
        createdBy: userId,
        status: dp > 0 ? 'PARTIAL' : 'UNPAID',
        totalAmount,
        paidAmount: dp,
        remainingAmount: remaining,
        dueDate: dto.dueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        notes: dto.notes || 'Kasbon Transaksi POS',
      });
      const savedDebt = await this.debtRepo.save(debt);

      if (dp > 0) {
        const payment = this.debtPaymentRepo.create({
          tenantId,
          debtId: savedDebt.id,
          cashierId: userId,
          amount: dp,
          method: 'CASH',
          notes: 'DP / Uang Muka Kasbon Awal',
        });
        await this.debtPaymentRepo.save(payment);
      }
    }

    // Update Table status if applicable
    if ((dto as any).tableId) {
      const table = await this.tableRepo.findOne({ where: { id: (dto as any).tableId, tenantId } });
      if (table) {
        table.status = 'OCCUPIED';
        table.currentOrderId = savedOrder.id;
        await this.tableRepo.save(table);
      }
    }

    // Cross-Module Real-time Event Emit: Auto-Sync to CashDigi & DigiStock
    try {
      const paidAmount =
        dto.paymentMethod === 'DEBT'
          ? Number(dto.dpAmount || 0)
          : Number(savedOrder.totalAmount || 0);

      this.eventEmitter.emit(
        'order.completed',
        new OrderCompletedEvent(
          tenantId,
          savedOrder.id,
          savedOrder.orderNumber,
          dto.outletId,
          orderItems.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            quantity: item.quantity,
            price: Number(item.price || 0),
            costPrice: Number(item.costPrice || 0),
          })),
          Number(savedOrder.totalAmount || 0),
          paidAmount,
          savedOrder.paymentMethod,
          savedOrder.customerId,
          savedOrder.customerName,
          userId,
          cleanUserName,
          savedOrder.createdAt || new Date(),
          Number(savedOrder.taxAmount || 0),
        ),
      );
    } catch (evtErr) {
      // Non-blocking error log
    }

    return savedOrder;
  }

  /**
   * Void Order / Pembatalan Struk Transaksi Kasir
   */
  async voidOrder(tenantId: string, orderId: string, reason?: string) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId, tenantId },
      relations: ['items'],
    });

    if (!order) {
      throw new NotFoundException('Transaksi pesanan tidak ditemukan.');
    }

    if (order.orderStatus === 'VOID') {
      throw new BadRequestException('Transaksi pesanan ini sudah di-void sebelumnya.');
    }

    order.orderStatus = 'VOID';
    order.notes = reason ? `[VOID]: ${reason}` : '[VOID]: Dibatalkan oleh Kasir/Manager';

    // Update table if it was tied to order
    if (order.tableId) {
      const table = await this.tableRepo.findOne({ where: { id: order.tableId, tenantId } });
      if (table && table.currentOrderId === order.id) {
        table.status = 'AVAILABLE';
        table.currentOrderId = undefined;
        await this.tableRepo.save(table);
      }
    }

    const savedVoided = await this.orderRepo.save(order);

    // Cross-Module Real-time Event Emit: Auto-Sync Void to CashDigi & DigiStock
    try {
      this.eventEmitter.emit(
        'order.voided',
        new OrderVoidedEvent(
          tenantId,
          savedVoided.id,
          savedVoided.orderNumber,
          savedVoided.outletId,
          (savedVoided.items || []).map((item) => ({
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            quantity: item.quantity,
            price: Number(item.price || 0),
          })),
          Number(savedVoided.totalAmount || 0),
          savedVoided.paymentMethod === 'DEBT' ? 0 : Number(savedVoided.totalAmount || 0),
          reason,
          undefined,
          undefined,
          new Date(),
        ),
      );
    } catch (evtErr) {
      // Non-blocking error log
    }

    return savedVoided;
  }

  // ---------------------------------------------------------------------------
  // TABLE MANAGEMENT FOR F&B DINE-IN
  // ---------------------------------------------------------------------------
  async getTables(tenantId: string, outletId?: string) {
    const where: any = { tenantId };
    if (outletId) where.outletId = outletId;
    return this.tableRepo.find({
      where,
      order: { tableNumber: 'ASC' },
    });
  }

  async createTable(tenantId: string, dto: any) {
    const table = this.tableRepo.create({
      tenantId,
      outletId: dto.outletId,
      tableNumber: dto.tableNumber,
      capacity: dto.capacity || 4,
      status: dto.status || 'AVAILABLE',
      notes: dto.notes,
    });
    return this.tableRepo.save(table);
  }

  async updateTable(tenantId: string, id: string, dto: any) {
    const table = await this.tableRepo.findOne({ where: { id, tenantId } });
    if (!table) throw new NotFoundException('Data meja tidak ditemukan.');

    if (dto.tableNumber) table.tableNumber = dto.tableNumber;
    if (dto.capacity !== undefined) table.capacity = dto.capacity;
    if (dto.status) table.status = dto.status;
    if (dto.currentOrderId !== undefined) table.currentOrderId = dto.currentOrderId;
    if (dto.notes !== undefined) table.notes = dto.notes;

    return this.tableRepo.save(table);
  }

  async deleteTable(tenantId: string, id: string) {
    const table = await this.tableRepo.findOne({ where: { id, tenantId } });
    if (!table) throw new NotFoundException('Data meja tidak ditemukan.');
    await this.tableRepo.remove(table);
    return { success: true, message: 'Meja berhasil dihapus.' };
  }

  async moveTable(tenantId: string, fromTableId: string, toTableId: string) {
    const fromTable = await this.tableRepo.findOne({ where: { id: fromTableId, tenantId } });
    const toTable = await this.tableRepo.findOne({ where: { id: toTableId, tenantId } });

    if (!fromTable || !toTable) {
      throw new NotFoundException('Data meja asal atau meja tujuan tidak ditemukan.');
    }

    if (toTable.status === 'OCCUPIED') {
      throw new BadRequestException(`Meja tujuan (${toTable.tableNumber}) sedang terisi pelanggan lain.`);
    }

    toTable.status = 'OCCUPIED';
    toTable.currentOrderId = fromTable.currentOrderId;

    fromTable.status = 'AVAILABLE';
    fromTable.currentOrderId = undefined;

    await this.tableRepo.save(fromTable);
    await this.tableRepo.save(toTable);

    return {
      success: true,
      message: `Berhasil memindahkan pesanan dari ${fromTable.tableNumber} ke ${toTable.tableNumber}.`,
    };
  }

  // ---------------------------------------------------------------------------
  // CUSTOMER DEBT & KASBON MANAGEMENT
  // ---------------------------------------------------------------------------
  async getDebts(tenantId: string, query?: { status?: string; customerId?: string; search?: string }) {
    const qb = this.debtRepo
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.customer', 'c')
      .leftJoinAndSelect('d.payments', 'p')
      .where('d.tenantId = :tenantId', { tenantId })
      .orderBy('d.dueDate', 'ASC')
      .addOrderBy('d.createdAt', 'DESC');

    if (query?.status && query.status !== 'ALL') {
      qb.andWhere('d.status = :status', { status: query.status });
    }

    if (query?.customerId) {
      qb.andWhere('d.customerId = :customerId', { customerId: query.customerId });
    }

    if (query?.search) {
      qb.andWhere('(c.name ILIKE :q OR c.phoneNumber ILIKE :q)', { q: `%${query.search}%` });
    }

    return qb.getMany();
  }

  async getDebtDetail(tenantId: string, id: string) {
    const debt = await this.debtRepo.findOne({
      where: { id, tenantId },
      relations: ['customer', 'payments'],
    });
    if (!debt) throw new NotFoundException('Data kasbon piutang tidak ditemukan.');
    return debt;
  }

  async payDebt(
    tenantId: string,
    debtId: string,
    cashierId: string,
    payload: { amount: number; method: string; notes?: string },
  ) {
    const debt = await this.getDebtDetail(tenantId, debtId);

    if (debt.status === 'PAID') {
      throw new BadRequestException('Kasbon / piutang ini sudah lunas.');
    }

    const payAmount = Number(payload.amount) || 0;
    const currentRemaining = Number(debt.remainingAmount);

    if (payAmount <= 0) {
      throw new BadRequestException('Nominal pembayaran harus lebih besar dari 0.');
    }

    if (payAmount > currentRemaining) {
      throw new BadRequestException(
        `Nominal bayar (Rp ${payAmount.toLocaleString('id-ID')}) melebihi sisa hutang (Rp ${currentRemaining.toLocaleString('id-ID')}).`,
      );
    }

    // 1. Create DebtPayment History Record
    const payment = this.debtPaymentRepo.create({
      tenantId,
      debtId: debt.id,
      cashierId,
      amount: payAmount,
      method: payload.method || 'CASH',
      notes: payload.notes || 'Pembayaran Cicilan Kasbon',
    });
    await this.debtPaymentRepo.save(payment);

    // 2. Recalculate Debt balances
    const newPaidAmount = Number(debt.paidAmount) + payAmount;
    const newRemainingAmount = Math.max(0, Number(debt.totalAmount) - newPaidAmount);
    const newStatus = newRemainingAmount <= 0 ? 'PAID' : 'PARTIAL';

    await this.debtRepo.update(debt.id, {
      paidAmount: newPaidAmount,
      remainingAmount: newRemainingAmount,
      status: newStatus,
      paidAt: newStatus === 'PAID' ? new Date() : undefined,
    });

    // 3. If fully PAID, update order status to PAID
    if (newStatus === 'PAID' && debt.orderId) {
      const order = await this.orderRepo.findOne({ where: { id: debt.orderId, tenantId } });
      if (order) {
        order.paymentStatus = 'PAID';
        await this.orderRepo.save(order);
      }
    }

    // 4. Decrement Customer totalDebt
    if (debt.customerId) {
      const cust = await this.customerRepo.findOne({ where: { id: debt.customerId, tenantId } });
      if (cust) {
        cust.totalDebt = Math.max(0, Number(cust.totalDebt || 0) - payAmount);
        await this.customerRepo.save(cust);
      }
    }

    // Cross-Module Real-time Event Emit: Auto-Sync Debt Payment to CashDigi
    try {
      this.eventEmitter.emit(
        'debt.paid',
        new DebtPaymentEvent(
          tenantId,
          debt.id,
          debt.customerId,
          debt.customer?.name || 'Pelanggan',
          payAmount,
          payload.method || 'CASH',
          cashierId,
          undefined,
          new Date(),
        ),
      );
    } catch (evtErr) {
      // Non-blocking error log
    }

    return this.getDebtDetail(tenantId, debtId);
  }

  // ---------------------------------------------------------------------------
  // PROMO & COUPON MANAGEMENT FOR POS
  // ---------------------------------------------------------------------------
  async getPromos(tenantId: string) {
    return this.promoRepo.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });
  }

  async createPromo(tenantId: string, dto: any) {
    const code = dto.code ? dto.code.toUpperCase().trim() : undefined;
    if (code) {
      const existing = await this.promoRepo.findOne({ where: { tenantId, code } });
      if (existing) {
        throw new BadRequestException(`Kode promo / kupon '${code}' sudah digunakan.`);
      }
    }

    const promo = this.promoRepo.create({
      tenantId,
      code,
      name: dto.name,
      discountType: dto.discountType || 'PERCENTAGE',
      discountValue: dto.discountValue || 0,
      minSubtotal: dto.minSubtotal || 0,
      buyProductId: dto.buyProductId || null,
      buyQuantity: dto.buyQuantity || 1,
      getProductId: dto.getProductId || null,
      getQuantity: dto.getQuantity || 1,
      promoType: dto.promoType || 'COUPON',
      isActive: dto.isActive ?? true,
    });

    return this.promoRepo.save(promo);
  }

  async updatePromo(tenantId: string, id: string, dto: any) {
    const promo = await this.promoRepo.findOne({ where: { id, tenantId } });
    if (!promo) throw new NotFoundException('Data promo / kupon tidak ditemukan.');

    if (dto.code !== undefined) promo.code = dto.code ? dto.code.toUpperCase().trim() : undefined;
    if (dto.name) promo.name = dto.name;
    if (dto.discountType) promo.discountType = dto.discountType;
    if (dto.discountValue !== undefined) promo.discountValue = dto.discountValue;
    if (dto.minSubtotal !== undefined) promo.minSubtotal = dto.minSubtotal;
    if (dto.buyProductId !== undefined) promo.buyProductId = dto.buyProductId;
    if (dto.buyQuantity !== undefined) promo.buyQuantity = dto.buyQuantity;
    if (dto.getProductId !== undefined) promo.getProductId = dto.getProductId;
    if (dto.getQuantity !== undefined) promo.getQuantity = dto.getQuantity;
    if (dto.promoType) promo.promoType = dto.promoType;
    if (dto.isActive !== undefined) promo.isActive = dto.isActive;

    return this.promoRepo.save(promo);
  }

  async deletePromo(tenantId: string, id: string) {
    const promo = await this.promoRepo.findOne({ where: { id, tenantId } });
    if (!promo) throw new NotFoundException('Data promo / kupon tidak ditemukan.');
    await this.promoRepo.remove(promo);
    return { success: true, message: 'Promo berhasil dihapus.' };
  }

  async validateCoupon(tenantId: string, code: string, subtotal: number) {
    if (!code) throw new BadRequestException('Kode kupon promo tidak boleh kosong.');

    const cleanCode = code.toUpperCase().trim();
    const promo = await this.promoRepo.findOne({
      where: { tenantId, code: cleanCode, isActive: true },
    });

    if (!promo) {
      throw new NotFoundException(`Kode voucher / kupon '${cleanCode}' tidak valid atau sudah tidak aktif.`);
    }

    if (subtotal < Number(promo.minSubtotal)) {
      throw new BadRequestException(
        `Kupon '${cleanCode}' memerlukan minimal transaksi belanja Rp ${Number(promo.minSubtotal).toLocaleString('id-ID')}.`
      );
    }

    let discountAmount = 0;
    if (promo.discountType === 'PERCENTAGE') {
      discountAmount = Math.round((subtotal * Number(promo.discountValue)) / 100);
    } else if (promo.discountType === 'FIXED') {
      discountAmount = Number(promo.discountValue);
    } else if (promo.discountType === 'BOGO') {
      discountAmount = Number(promo.discountValue || 0);
    }

    return {
      valid: true,
      code: promo.code,
      name: promo.name,
      discountType: promo.discountType,
      discountValue: Number(promo.discountValue),
      discountAmount: Math.min(discountAmount, subtotal),
      buyProductId: promo.buyProductId,
      buyQuantity: promo.buyQuantity,
      getProductId: promo.getProductId,
      getQuantity: promo.getQuantity,
    };
  }

  /**
   * Generates official Excel Template for bulk product import
   */
  getExcelTemplate(): Buffer {
    const headers = [
      ['SKU / Barcode', 'Nama Produk', 'Kategori', 'Harga Jual (Rp)', 'Harga Modal (Rp)', 'Stok Awal', 'Satuan / Unit', 'Stok Minimum Alert'],
      ['ATK-001', 'Buku Tulis Sidu 38 Lembar', 'Alat Tulis Kantor', 5000, 3500, 100, 'Pcs', 10],
      ['MIN-002', 'Kopi Kenangan Mantan Porsi Botol', 'Minuman', 18000, 12000, 50, 'Botol', 5],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(headers);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Import DigitaSuite');

    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  /**
   * Processes Bulk Product Import from Excel Buffer or JSON rows
   */
  async importProductsFromExcel(tenantId: string, fileBufferOrRows: Buffer | any[], outletId?: string) {
    let rows: any[] = [];

    if (Array.isArray(fileBufferOrRows)) {
      rows = fileBufferOrRows;
    } else if (Buffer.isBuffer(fileBufferOrRows)) {
      const workbook = XLSX.read(fileBufferOrRows, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json<any>(worksheet);
    }

    if (!rows || rows.length === 0) {
      throw new BadRequestException('File Excel kosong atau tidak memiliki baris data yang valid.');
    }

    let successCount = 0;
    const errorLogs: string[] = [];

    // Get or Create categories mapping
    const existingCategories = await this.categoryRepo.find({ where: { tenantId } });
    const categoryMap = new Map<string, string>();
    existingCategories.forEach((c) => categoryMap.set(c.name.toLowerCase().trim(), c.id));

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const rowNum = index + 2; // Row number in Excel sheet

      // Robust Header Lookup by matching normalized keys
      const rowKeys = Object.keys(row);
      const findVal = (terms: string[]) => {
        for (const k of rowKeys) {
          const norm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
          for (const t of terms) {
            const normT = t.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (norm === normT || norm.includes(normT) || normT.includes(norm)) {
              return row[k];
            }
          }
        }
        return undefined;
      };

      const sku = String(findVal(['sku', 'barcode', 'kode']) || '').trim();
      const name = String(findVal(['namaproduk', 'namabarang', 'nama', 'name', 'produk']) || '').trim();
      const categoryName = String(findVal(['kategori', 'category']) || 'Umum').trim();
      const priceVal = Number(findVal(['hargajual', 'harga', 'price', 'jual']) || 0);
      const costVal = Number(findVal(['hargamodal', 'modal', 'costprice', 'hpp']) || 0);
      const stockVal = Number(findVal(['stokawal', 'stok', 'stock', 'jumlah']) || 0);
      const unitVal = String(findVal(['satuan', 'unit']) || 'Pcs').trim();
      const minStockVal = Number(findVal(['stokminimum', 'minstock', 'alert']) || 5);
      const shelfVal = String(findVal(['rak', 'lokasirak', 'lokasi', 'shelf', 'shelflocation']) || '').trim();

      if (!name) {
        errorLogs.push(`Baris #${rowNum}: Nama produk tidak boleh kosong.`);
        continue;
      }

      if (isNaN(priceVal) || priceVal < 0) {
        errorLogs.push(`Baris #${rowNum} ('${name}'): Harga jual tidak valid.`);
        continue;
      }

      // Auto-Create Category if not exists
      let categoryId = categoryMap.get(categoryName.toLowerCase());
      if (!categoryId) {
        const slugCode = categoryName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '');
        const newCat = this.categoryRepo.create({
          tenantId,
          name: categoryName,
          code: slugCode || `cat-${Date.now()}`,
          isActive: true,
        });
        const savedCat = await this.categoryRepo.save(newCat);
        categoryId = savedCat.id;
        categoryMap.set(categoryName.toLowerCase(), savedCat.id);
      }

      // Generate SKU if missing
      const finalSku = sku || `SKU-${Date.now().toString().slice(-6)}-${index + 1}`;

      // Upsert Product in pos_products
      const existingProduct = await this.productRepo.findOne({
        where: { tenantId, sku: finalSku },
      });

      let targetProductId = '';
      if (existingProduct) {
        existingProduct.name = name;
        existingProduct.categoryId = categoryId;
        existingProduct.price = priceVal;
        existingProduct.costPrice = costVal;
        existingProduct.stock = stockVal;
        existingProduct.unit = unitVal;
        existingProduct.isActive = true;
        if (outletId) existingProduct.outletId = outletId;
        const saved = await this.productRepo.save(existingProduct);
        targetProductId = saved.id;
      } else {
        const newProd = this.productRepo.create({
          tenantId,
          outletId: outletId || (null as any),
          categoryId,
          sku: finalSku,
          name,
          price: priceVal,
          costPrice: costVal,
          stock: stockVal,
          unit: unitVal,
          isActive: true,
        });
        const saved = await this.productRepo.save(newProd);
        targetProductId = saved.id;
      }

      if (outletId) {
        const os = await this.getOrCreateOutletStock(tenantId, outletId, targetProductId, stockVal, costVal);
        os.stock = stockVal;
        os.costPrice = costVal;
        os.minStock = minStockVal;
        if (shelfVal) os.shelfLocation = shelfVal;
        await this.outletStockRepo.save(os);
      }

      successCount++;
    }

    if (successCount === 0 && errorLogs.length > 0) {
      throw new BadRequestException(`Gagal meng-import produk: ${errorLogs.join('; ')}`);
    }

    return {
      success: true,
      message: `Berhasil meng-import ${successCount} produk dari total ${rows.length} baris data Excel.`,
      totalRows: rows.length,
      totalSuccess: successCount,
      totalErrors: errorLogs.length,
      errors: errorLogs,
    };
  }

  /**
   * 1-Click Seed Sample Store Data (F&B / Coffee Cafe)
   * Seeds 3 Categories, 6 Products, Outlet Stocks, Initial Cash, and 2 completed Orders
   */
  async seedSampleData(tenantId: string, outletId?: string, createdById?: string, createdByName?: string) {
    if (!tenantId) {
      throw new BadRequestException('ID tenant tidak valid.');
    }

    // 1. Resolve target outlet
    let targetOutlet: Outlet | null = null;
    if (outletId) {
      targetOutlet = await this.outletRepo.findOne({ where: { id: outletId, tenantId } });
    }
    if (!targetOutlet) {
      targetOutlet = await this.outletRepo.findOne({
        where: { tenantId, isMain: true },
      });
    }
    if (!targetOutlet) {
      targetOutlet = await this.outletRepo.findOne({
        where: { tenantId },
        order: { createdAt: 'ASC' },
      });
    }
    if (!targetOutlet) {
      targetOutlet = await this.outletRepo.save(
        this.outletRepo.create({
          tenantId,
          code: 'OTL-001',
          name: 'Outlet Utama',
          isMain: true,
          timezone: 'WIB',
          isActive: true,
        }),
      );
    }

    // 2. Check existing products
    const existingProdCount = await this.productRepo.count({ where: { tenantId } });
    if (existingProdCount > 0) {
      return {
        success: true,
        alreadySeeded: true,
        message: `Toko Anda sudah memiliki ${existingProdCount} produk terdaftar. Data contoh tidak ditimpa.`,
        totalProducts: existingProdCount,
      };
    }

    // 3. Create 3 Categories
    let catKopi = await this.categoryRepo.findOne({ where: { tenantId, code: 'CAT-KOPI' } });
    if (!catKopi) {
      catKopi = await this.categoryRepo.save(
        this.categoryRepo.create({
          tenantId,
          code: 'CAT-KOPI',
          name: 'Minuman Kopi',
          description: 'Aneka olahan espresso, americano, dan kopi susu gula aren',
          icon: 'Coffee',
          isActive: true,
        }),
      );
    }

    let catNonKopi = await this.categoryRepo.findOne({ where: { tenantId, code: 'CAT-NONKOPI' } });
    if (!catNonKopi) {
      catNonKopi = await this.categoryRepo.save(
        this.categoryRepo.create({
          tenantId,
          code: 'CAT-NONKOPI',
          name: 'Non-Kopi & Milk Tea',
          description: 'Matcha latte, earl grey tea, dan cokelat susu segar',
          icon: 'CupSoda',
          isActive: true,
        }),
      );
    }

    let catSnack = await this.categoryRepo.findOne({ where: { tenantId, code: 'CAT-SNACK' } });
    if (!catSnack) {
      catSnack = await this.categoryRepo.save(
        this.categoryRepo.create({
          tenantId,
          code: 'CAT-SNACK',
          name: 'Cemilan & Roti',
          description: 'Croissant, toast bantal, brownies, dan camilan',
          icon: 'Sandwich',
          isActive: true,
        }),
      );
    }

    // 4. Create 6 Sample Products
    const sampleProducts = [
      {
        tenantId,
        categoryId: catKopi.id,
        sku: 'SKU-KPG-001',
        name: 'Kopi Kenangan Mantan (Gula Aren)',
        description: 'Espresso blend khas dengan susu segar dan gula aren murni',
        price: 18000,
        costPrice: 7000,
        stock: 120,
        unit: 'Cup',
        isActive: true,
      },
      {
        tenantId,
        categoryId: catKopi.id,
        sku: 'SKU-KPG-002',
        name: 'Americano Cold Brew',
        description: 'Single origin espresso dengan es batu segar',
        price: 15000,
        costPrice: 5000,
        stock: 90,
        unit: 'Cup',
        isActive: true,
      },
      {
        tenantId,
        categoryId: catKopi.id,
        sku: 'SKU-KPG-003',
        name: 'Caramel Macchiato Creamy',
        description: 'Espresso dengan sirup karamel gurih dan susu lembut',
        price: 22000,
        costPrice: 9000,
        stock: 65,
        unit: 'Cup',
        isActive: true,
      },
      {
        tenantId,
        categoryId: catNonKopi.id,
        sku: 'SKU-TEA-001',
        name: 'Matcha Green Tea Latte',
        description: 'Matcha Jepang premium berpadu susu segar pilihan',
        price: 20000,
        costPrice: 8500,
        stock: 80,
        unit: 'Cup',
        isActive: true,
      },
      {
        tenantId,
        categoryId: catNonKopi.id,
        sku: 'SKU-TEA-002',
        name: 'Earl Grey Milk Tea',
        description: 'Seduhan teh earl grey wangi dengan creamer susu manis',
        price: 18000,
        costPrice: 7500,
        stock: 70,
        unit: 'Cup',
        isActive: true,
      },
      {
        tenantId,
        categoryId: catSnack.id,
        sku: 'SKU-SNK-001',
        name: 'Roti Cokelat Keju Melt',
        description: 'Roti bantal panggang lembut dengan isian lumer cokelat keju',
        price: 12000,
        costPrice: 5500,
        stock: 45,
        unit: 'Porsi',
        isActive: true,
      },
    ];

    const savedProducts: PosProduct[] = [];
    for (const prod of sampleProducts) {
      const saved = await this.productRepo.save(this.productRepo.create(prod));
      savedProducts.push(saved);

      // Seed OutletStock
      const os = await this.getOrCreateOutletStock(tenantId, targetOutlet.id, saved.id, prod.stock, prod.costPrice);
      os.stock = prod.stock;
      os.costPrice = prod.costPrice;
      os.minStock = 10;
      await this.outletStockRepo.save(os);
    }

    // 5. Seed 2 Sample Completed Orders (omset & graphs)
    const existingOrderCount = await this.orderRepo.count({ where: { tenantId } });
    if (existingOrderCount === 0) {
      const order1 = this.orderRepo.create({
        tenantId,
        outletId: targetOutlet.id,
        orderNumber: `ORD-${Date.now().toString().slice(-6)}-001`,
        customerName: 'Ahmad Faisal',
        orderType: 'DINE_IN',
        tableName: 'Meja 02',
        subtotal: 48000,
        taxAmount: 0,
        discountAmount: 0,
        totalAmount: 48000,
        cashAmount: 50000,
        changeAmount: 2000,
        paymentMethod: 'CASH',
        paymentStatus: 'PAID',
        orderStatus: 'COMPLETED',
        createdById,
        createdByName: createdByName || 'Owner Usaha',
        items: [
          this.orderItemRepo.create({
            productId: savedProducts[0].id,
            productName: savedProducts[0].name,
            sku: savedProducts[0].sku,
            price: savedProducts[0].price,
            costPrice: savedProducts[0].costPrice,
            quantity: 2,
            subtotal: 36000,
          }),
          this.orderItemRepo.create({
            productId: savedProducts[5].id,
            productName: savedProducts[5].name,
            sku: savedProducts[5].sku,
            price: savedProducts[5].price,
            costPrice: savedProducts[5].costPrice,
            quantity: 1,
            subtotal: 12000,
          }),
        ],
      });
      await this.orderRepo.save(order1);

      const order2 = this.orderRepo.create({
        tenantId,
        outletId: targetOutlet.id,
        orderNumber: `ORD-${Date.now().toString().slice(-6)}-002`,
        customerName: 'Siti Nurhaliza',
        orderType: 'TAKEAWAY',
        subtotal: 15000,
        taxAmount: 0,
        discountAmount: 0,
        totalAmount: 15000,
        cashAmount: 15000,
        changeAmount: 0,
        paymentMethod: 'QRIS',
        paymentStatus: 'PAID',
        orderStatus: 'COMPLETED',
        createdById,
        createdByName: createdByName || 'Owner Usaha',
        items: [
          this.orderItemRepo.create({
            productId: savedProducts[1].id,
            productName: savedProducts[1].name,
            sku: savedProducts[1].sku,
            price: savedProducts[1].price,
            costPrice: savedProducts[1].costPrice,
            quantity: 1,
            subtotal: 15000,
          }),
        ],
      });
      await this.orderRepo.save(order2);
    }

    // 6. Seed Initial Cash Entry
    const cashCount = await this.cashDigiRepo.count({ where: { tenantId } });
    if (cashCount === 0) {
      await this.cashDigiRepo.save(
        this.cashDigiRepo.create({
          tenantId,
          outletId: targetOutlet.id,
          type: 'IN',
          category: 'MODAL_AWAL',
          amount: 500000,
          paymentMethod: 'CASH',
          description: 'Modal Awal Kasir Harian',
          source: 'MANUAL',
          createdById,
          createdByName: createdByName || 'Owner Usaha',
        }),
      );
    }

    return {
      success: true,
      message: `Data contoh berhasil dimuat! 3 kategori, ${savedProducts.length} produk menu, stok gudang, modal kas awal, dan 2 transaksi simulasi siap digunakan.`,
      outletName: targetOutlet.name,
      totalProducts: savedProducts.length,
    };
  }
}
