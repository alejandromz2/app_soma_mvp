import { Injectable } from '@nestjs/common';
import { IRucVerificationProvider, RucVerificationResult } from './ruc-verification-provider.interface';

/**
 * Validación de RUC peruano: 11 dígitos y checksum (módulo 11).
 * Stub: solo valida formato; verify() marca como verificado sin consulta externa.
 */
@Injectable()
export class StubRucProvider implements IRucVerificationProvider {
  private static readonly RUC_LENGTH = 11;

  validateFormat(ruc: string): RucVerificationResult {
    const digits = ruc.replace(/\D/g, '');
    if (digits.length !== StubRucProvider.RUC_LENGTH) {
      return { valid: false, message: 'RUC debe tener 11 dígitos' };
    }
    if (!/^\d+$/.test(digits)) {
      return { valid: false, message: 'RUC debe contener solo números' };
    }
    if (!this.checkChecksum(digits)) {
      return { valid: false, message: 'RUC con dígito verificador inválido' };
    }
    return { valid: true };
  }

  /**
   * Checksum módulo 11 para RUC peruano (simplificado para 11 dígitos).
   */
  private checkChecksum(digits: string): boolean {
    const factors = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(digits[i], 10) * factors[i];
    }
    const remainder = sum % 11;
    const checkDigit = remainder === 0 ? 0 : 11 - remainder;
    return checkDigit === parseInt(digits[10], 10);
  }

  async verify(ruc: string): Promise<RucVerificationResult> {
    const format = this.validateFormat(ruc);
    if (!format.valid) return format;
    return { valid: true, verified: true, message: 'Verificación stub (MVP)' };
  }
}
