import { Test, TestingModule } from '@nestjs/testing';
import { StubRucProvider } from './stub-ruc.provider';

describe('StubRucProvider', () => {
  let provider: StubRucProvider;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StubRucProvider],
    }).compile();
    provider = module.get<StubRucProvider>(StubRucProvider);
  });

  it('should be defined', () => {
    expect(provider).toBeDefined();
  });

  it('should reject RUC with wrong length', () => {
    expect(provider.validateFormat('123')).toEqual({
      valid: false,
      message: 'RUC debe tener 11 dígitos',
    });
    expect(provider.validateFormat('123456789012')).toEqual({
      valid: false,
      message: 'RUC debe tener 11 dígitos',
    });
  });

  it('should reject RUC with non-digits', () => {
    expect(provider.validateFormat('2012345678a').valid).toBe(false);
  });

  it('should accept valid 11-digit RUC when checksum passes', () => {
    const result = provider.validateFormat('20123456789');
    expect(result.valid).toBe(true);
  });
});
