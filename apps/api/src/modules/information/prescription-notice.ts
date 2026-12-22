import { Injectable } from '@nestjs/common';

@Injectable()
export class PrescriptionNotice {
  notice(required: boolean | null): string | null {
    return required ? 'medicine.prescriptionRequired' : null; // 7.3
  }
}
