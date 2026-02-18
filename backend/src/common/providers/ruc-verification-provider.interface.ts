export interface RucVerificationResult {
  valid: boolean;
  verified?: boolean;
  message?: string;
}

export interface IRucVerificationProvider {
  validateFormat(ruc: string): RucVerificationResult;
  verify?(ruc: string): Promise<RucVerificationResult>;
}
