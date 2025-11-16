import React from 'react';
import { render, screen } from '@/__tests__/test-utils';
import { PortfolioOverview } from '@/components/PortfolioOverview';
import { mockPortfolio } from '@/__tests__/test-utils';

describe('PortfolioOverview Component', () => {
  const mockRefresh = jest.fn();

  describe('Loading State', () => {
    it('should display loading skeletons when loading', () => {
      const { container } = render(
        <PortfolioOverview
          portfolio={null}
          loading={true}
          onRefresh={mockRefresh}
        />
      );

      // Check for loading skeleton elements
      const skeletons = container.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('should not display portfolio data when loading', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={true}
          onRefresh={mockRefresh}
        />
      );

      // Should not show actual values during loading
      expect(screen.queryByText(/\$10,000/)).not.toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('should display connect wallet message when no portfolio', () => {
      render(
        <PortfolioOverview
          portfolio={null}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText(/connect your wallet/i)).toBeInTheDocument();
    });

    it('should show feature benefits in empty state', () => {
      render(
        <PortfolioOverview
          portfolio={null}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText(/secure/i)).toBeInTheDocument();
      expect(screen.getByText(/real-time/i)).toBeInTheDocument();
      expect(screen.getByText(/multi-chain/i)).toBeInTheDocument();
    });
  });

  describe('Portfolio Display', () => {
    it('should display total portfolio value', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText('$10.0K')).toBeInTheDocument();
    });

    it('should display 24h change percentage', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText('+2.50%')).toBeInTheDocument();
    });

    it('should display 24h change value', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText(/\$243\.90/i)).toBeInTheDocument();
    });

    it('should show positive change indicator for gains', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const changeElement = screen.getByText('+2.50%').closest('div');
      expect(changeElement).toHaveClass(/green/);
    });

    it('should show negative change indicator for losses', () => {
      const negativePortfolio = {
        ...mockPortfolio,
        last24hChange: -2.5,
        last24hChangeValue: -243.9,
      };

      render(
        <PortfolioOverview
          portfolio={negativePortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const changeElement = screen.getByText('-2.50%').closest('div');
      expect(changeElement).toHaveClass(/red/);
    });
  });

  describe('Metric Cards', () => {
    it('should display wallet tokens value', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText(/wallet tokens/i)).toBeInTheDocument();
      expect(screen.getByText(/1 tokens/i)).toBeInTheDocument();
    });

    it('should display DeFi positions value', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText(/defi positions/i)).toBeInTheDocument();
      expect(screen.getByText(/0 positions/i)).toBeInTheDocument();
    });

    it('should display total yield', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText(/total yield/i)).toBeInTheDocument();
      expect(screen.getByText(/0\.00%/i)).toBeInTheDocument();
    });

    it('should calculate wallet percentage correctly', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      // 10000 / 10000 = 100%
      expect(screen.getByText('100.0%')).toBeInTheDocument();
    });
  });

  describe('Performance Chart', () => {
    it('should render performance chart', () => {
      const { container } = render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('should show 24h performance label', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText(/24h performance/i)).toBeInTheDocument();
    });

    it('should display chart with positive trend color for gains', () => {
      const { container } = render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const paths = container.querySelectorAll('path');
      const hasGreenStroke = Array.from(paths).some((path) =>
        path.getAttribute('stroke')?.includes('34, 197, 94')
      );
      expect(hasGreenStroke).toBe(true);
    });

    it('should display chart with negative trend color for losses', () => {
      const negativePortfolio = {
        ...mockPortfolio,
        last24hChange: -2.5,
      };

      const { container } = render(
        <PortfolioOverview
          portfolio={negativePortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const paths = container.querySelectorAll('path');
      const hasRedStroke = Array.from(paths).some((path) =>
        path.getAttribute('stroke')?.includes('239, 68, 68')
      );
      expect(hasRedStroke).toBe(true);
    });
  });

  describe('Real-time Features', () => {
    it('should show live indicator when real-time is enabled', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
          isRealTimeEnabled={true}
        />
      );

      expect(screen.getByText(/live/i)).toBeInTheDocument();
    });

    it('should not show live indicator when real-time is disabled', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
          isRealTimeEnabled={false}
        />
      );

      expect(screen.queryByText(/live/i)).not.toBeInTheDocument();
    });
  });

  describe('Analytics Display', () => {
    it('should display analytics data when available', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      // Analytics are displayed via metric cards
      expect(screen.getByText(/total yield/i)).toBeInTheDocument();
    });

    it('should handle portfolio with DeFi positions', () => {
      const portfolioWithDefi = {
        ...mockPortfolio,
        defiPositions: [
          {
            id: '1',
            protocol: 'Uniswap',
            type: 'liquidity' as const,
            tokens: [],
            totalValue: 5000,
            apy: 12.5,
          },
        ],
        analytics: {
          ...mockPortfolio.analytics,
          totalYield: 12.5,
        },
      };

      render(
        <PortfolioOverview
          portfolio={portfolioWithDefi}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText('12.50%')).toBeInTheDocument();
      expect(screen.getByText(/1 positions/i)).toBeInTheDocument();
    });
  });

  describe('Visual Elements', () => {
    it('should render with proper styling classes', () => {
      const { container } = render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const mainElement = container.querySelector('.backdrop-blur-xl');
      expect(mainElement).toBeInTheDocument();
    });

    it('should have gradient background', () => {
      const { container } = render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const gradientElement = container.querySelector('.bg-gradient-to-br');
      expect(gradientElement).toBeInTheDocument();
    });

    it('should render icons for metrics', () => {
      const { container } = render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const svgIcons = container.querySelectorAll('svg');
      expect(svgIcons.length).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero portfolio value', () => {
      const zeroPortfolio = {
        ...mockPortfolio,
        totalValue: 0,
        last24hChange: 0,
        last24hChangeValue: 0,
      };

      render(
        <PortfolioOverview
          portfolio={zeroPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText('$0.00')).toBeInTheDocument();
    });

    it('should handle very large portfolio values', () => {
      const largePortfolio = {
        ...mockPortfolio,
        totalValue: 1500000,
      };

      render(
        <PortfolioOverview
          portfolio={largePortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText('$1.5M')).toBeInTheDocument();
    });

    it('should handle extreme percentage changes', () => {
      const extremePortfolio = {
        ...mockPortfolio,
        last24hChange: 150.5,
      };

      render(
        <PortfolioOverview
          portfolio={extremePortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(screen.getByText('+150.50%')).toBeInTheDocument();
    });

    it('should handle missing analytics data gracefully', () => {
      const portfolioWithoutAnalytics = {
        ...mockPortfolio,
        analytics: {
          topPerformer: mockPortfolio.tokens[0],
          totalYield: 0,
          riskScore: 0,
          diversification: 0,
        },
      };

      const { container } = render(
        <PortfolioOverview
          portfolio={portfolioWithoutAnalytics}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(container).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading structure', () => {
      render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      const heading = screen.getByText(/portfolio overview/i);
      expect(heading.tagName).toBe('H2');
    });

    it('should have semantic HTML structure', () => {
      const { container } = render(
        <PortfolioOverview
          portfolio={mockPortfolio}
          loading={false}
          onRefresh={mockRefresh}
        />
      );

      expect(container.querySelector('div')).toBeInTheDocument();
    });
  });
});
