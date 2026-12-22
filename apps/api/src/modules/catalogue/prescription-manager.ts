import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductRepository } from './product.repository.js';

/** PrescriptionManager from PM2 S4: a person sets this from an official source. null means "not known", never "no". */
@Injectable()
export class PrescriptionManager {
  constructor(private readonly products: ProductRepository) {}

  async update(id: string, requiresPrescription: boolean | null, adminId: string) {
    if (!(await this.products.setPrescription(id, requiresPrescription, adminId))) {
      throw new NotFoundException({ code: 'NO_SUCH_MEDICINE', message: 'Medicine not found.' });
    }
    return { ok: true };
  }
}
