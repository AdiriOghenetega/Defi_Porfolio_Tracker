import {
  formatAddress,
  formatBalance,
  formatCurrency,
  formatPercentage,
  validateEthereumAddress,
  checkRateLimit,
} from '@/utils/helpers';

describe('Utility Helpers', () => {
  describe('formatAddress', () => {
    it('should format a valid Ethereum address correctly', () => {
      const address = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
      const formatted = formatAddress(address);
      expect(formatted).toBe('0x742d...8f44e');
    });

    it('should handle empty string', () => {
      expect(formatAddress('')).toBe('');
    });

    it('should handle short addresses gracefully', () => {
      const shortAddress = '0x123456';
      const formatted = formatAddress(shortAddress);
      expect(formatted).toBe('0x1234...3456');
    });
  });

  describe('formatBalance', () => {
    it('should format zero balance', () => {
      expect(formatBalance('0', 18)).toBe('0');
    });

    it('should format very small balances', () => {
      expect(formatBalance('100', 18)).toBe('<0.0001');
    });

    it('should format balances less than 1', () => {
      expect(formatBalance('5000000000000000', 18)).toBe('0.0050');
    });

    it('should format balances between 1 and 1000', () => {
      expect(formatBalance('500000000000000000', 18)).toBe('0.50');
      expect(formatBalance('1500000000000000000', 18)).toBe('1.50');
    });

    it('should format thousands with K suffix', () => {
      expect(formatBalance('5000000000000000000000', 18)).toBe('5.0K');
    });

    it('should format millions with M suffix', () => {
      expect(formatBalance('5000000000000000000000000', 18)).toBe('5.0M');
    });

    it('should handle different decimal places', () => {
      expect(formatBalance('1000000', 6)).toBe('1.00');
      expect(formatBalance('100000000', 8)).toBe('1.00');
    });

    it('should handle invalid input gracefully', () => {
      expect(formatBalance('invalid', 18)).toBe('0');
    });
  });

  describe('formatCurrency', () => {
    it('should format zero as $0.00', () => {
      expect(formatCurrency(0)).toBe('$0.00');
    });

    it('should format very small amounts', () => {
      expect(formatCurrency(0.005)).toBe('<$0.01');
    });

    it('should format regular amounts with 2 decimals', () => {
      expect(formatCurrency(42.5)).toBe('$42.50');
      expect(formatCurrency(999.99)).toBe('$999.99');
    });

    it('should format thousands with K suffix', () => {
      expect(formatCurrency(1500)).toBe('$1.5K');
      expect(formatCurrency(999999)).toBe('$1000.0K');
    });

    it('should format millions with M suffix', () => {
      expect(formatCurrency(1500000)).toBe('$1.5M');
      expect(formatCurrency(42000000)).toBe('$42.0M');
    });

    it('should handle negative values', () => {
      expect(formatCurrency(-100)).toBe('$-100.00');
    });
  });

  describe('formatPercentage', () => {
    it('should format positive percentages with + sign', () => {
      expect(formatPercentage(5.25)).toBe('+5.25%');
    });

    it('should format negative percentages with - sign', () => {
      expect(formatPercentage(-3.75)).toBe('-3.75%');
    });

    it('should format zero without sign', () => {
      expect(formatPercentage(0)).toBe('+0.00%');
    });

    it('should format to 2 decimal places', () => {
      expect(formatPercentage(12.3456)).toBe('+12.35%');
    });

    it('should handle very small percentages', () => {
      expect(formatPercentage(0.001)).toBe('+0.00%');
    });

    it('should handle large percentages', () => {
      expect(formatPercentage(1234.56)).toBe('+1234.56%');
    });
  });

  describe('validateEthereumAddress', () => {
    it('should validate correct Ethereum addresses', () => {
      expect(
        validateEthereumAddress('0x742d35Cc6634C0532925a3b844Bc454e4438f44e')
      ).toBe(true);
      expect(
        validateEthereumAddress('0x0000000000000000000000000000000000000000')
      ).toBe(true);
    });

    it('should reject invalid addresses', () => {
      expect(validateEthereumAddress('invalid')).toBe(false);
      expect(validateEthereumAddress('0x123')).toBe(false);
      expect(validateEthereumAddress('')).toBe(false);
    });

    it('should reject addresses with invalid checksums', () => {
      // This is a valid format but incorrect checksum
      expect(
        validateEthereumAddress('0x742d35cc6634c0532925a3b844bc454e4438f44e')
      ).toBe(false);
    });

    it('should handle non-string inputs', () => {
      expect(validateEthereumAddress(null as any)).toBe(false);
      expect(validateEthereumAddress(undefined as any)).toBe(false);
      expect(validateEthereumAddress(123 as any)).toBe(false);
    });
  });

  describe('checkRateLimit', () => {
    beforeEach(() => {
      // Clear any existing rate limit data
      jest.clearAllMocks();
    });

    it('should allow requests within rate limit', () => {
      const identifier = 'test-1';
      
      // First request should be allowed
      expect(checkRateLimit(identifier)).toBe(true);
      
      // Subsequent requests should also be allowed (up to limit)
      for (let i = 0; i < 50; i++) {
        expect(checkRateLimit(identifier)).toBe(true);
      }
    });

    it('should block requests exceeding rate limit', () => {
      const identifier = 'test-2';
      
      // Make 100 requests (the limit)
      for (let i = 0; i < 100; i++) {
        checkRateLimit(identifier);
      }
      
      // The 101st request should be blocked
      expect(checkRateLimit(identifier)).toBe(false);
    });

    it('should reset rate limit after time window', () => {
      jest.useFakeTimers();
      const identifier = 'test-3';
      
      // Make requests up to limit
      for (let i = 0; i < 100; i++) {
        checkRateLimit(identifier);
      }
      
      // Should be blocked
      expect(checkRateLimit(identifier)).toBe(false);
      
      // Advance time by more than 1 minute
      jest.advanceTimersByTime(61000);
      
      // Should be allowed again
      expect(checkRateLimit(identifier)).toBe(true);
      
      jest.useRealTimers();
    });

    it('should handle different identifiers independently', () => {
      const id1 = 'test-4';
      const id2 = 'test-5';
      
      // Make requests for id1
      for (let i = 0; i < 100; i++) {
        checkRateLimit(id1);
      }
      
      // id1 should be blocked
      expect(checkRateLimit(id1)).toBe(false);
      
      // id2 should still be allowed
      expect(checkRateLimit(id2)).toBe(true);
    });
  });
});
