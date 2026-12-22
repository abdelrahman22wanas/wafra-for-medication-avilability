import { randomInt } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { OrderStatus, Role } from '../../generated/prisma/enums.js';
import { StockService } from '../stock/stock.service.js';
import { VerificationService } from '../verification/verification.service.js';
import { ACTIVE, OrderRepository } from './order.repository.js';

const MAX_ACTIVE = 5;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // without 0, O, 1, I and L, which look alike

/** The status an order must have before the pharmacist can change it to this one. */
const BEFORE = { READY: ['RESERVED'], COLLECTED: ['READY'], CANCELLED: ACTIVE } satisfies Partial<Record<OrderStatus, OrderStatus[]>>;
export type PharmacistStatus = keyof typeof BEFORE;

/** OrderManager from PM2 S13. Reservations only: the patient pays at the pharmacy until Paymob is added. */
@Injectable()
export class OrderManager {
  constructor(
    private readonly orders: OrderRepository,
    private readonly stock: StockService,
    private readonly verification: VerificationService,
  ) {}

  async reserve(patientId: string, stockRecordId: string, quantity: number) {
    const [record] = await this.stock.getRecords([stockRecordId]);
    if (!record || !(await this.verification.isApproved(record.pharmacyId))) {
      throw new NotFoundException({ code: 'STOCK_RECORD_NOT_FOUND', message: 'This pharmacy does not list the medicine.' });
    }
    if (record.status === 'OUT') throw new ConflictException({ code: 'NOT_IN_STOCK', message: 'The pharmacy has run out of this medicine.' });

    const { pharmacyId, productId } = record;
    const code = Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    return this.orders.create({ code, patientId, pharmacyId, productId, quantity }, (active) => {
      if (active.some((o) => o.pharmacyId === pharmacyId && o.items.some((i) => i.productId === productId))) {
        throw new ConflictException({ code: 'ALREADY_RESERVED', message: 'You already reserved this medicine at this pharmacy.' });
      }
      if (active.length >= MAX_ACTIVE) {
        throw new ConflictException({ code: 'TOO_MANY_ORDERS', message: `You can have ${MAX_ACTIVE} open reservations at a time.` });
      }
    });
  }

  async listForPatient(patientId: string) {
    return this.withProducts(await this.orders.listForPatient(patientId));
  }

  async receipt(patientId: string, id: string) {
    const [order] = await this.withProducts(await this.orders.listForPatient(patientId, id));
    if (!order) throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: 'Reservation not found.' });
    return order;
  }

  async listForPharmacy(pharmacyId: string) {
    return this.withProducts(await this.orders.listForPharmacy(pharmacyId));
  }

  cancel(patientId: string, id: string) {
    return this.move({ patientId }, id, ACTIVE, 'CANCELLED', 'PATIENT');
  }

  setStatus(pharmacyId: string, id: string, status: PharmacistStatus) {
    return this.move({ pharmacyId }, id, BEFORE[status], status, status === 'CANCELLED' ? 'PHARMACIST' : undefined);
  }

  private async move(owner: { patientId: string } | { pharmacyId: string }, id: string, from: OrderStatus[], to: OrderStatus, cancelledBy?: Role) {
    if (await this.orders.move(owner, id, from, to, cancelledBy)) return { ok: true };
    if (!(await this.orders.exists(owner, id))) throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: 'Reservation not found.' });
    throw new ConflictException({ code: 'ORDER_CHANGED', message: 'This reservation has already changed.' });
  }

  private async withProducts<T extends { items: { productId: string; quantity: number }[] }>(orders: T[]) {
    const products = await this.stock.getProducts(orders.flatMap((o) => o.items));
    return orders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i, product: products.get(i.productId) ?? null })) }));
  }
}
