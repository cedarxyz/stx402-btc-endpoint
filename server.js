import express from 'express';
import cors from 'cors';
import axios from 'axios';
import 'dotenv/config';
import { x402PaymentRequired, BTCtoSats } from 'x402-stacks';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3402;
const PAYMENT_ADDRESS = process.env.PAYMENT_ADDRESS;
const PRICE_SATS = BTCtoSats(0.00000100); // 100 sats (about $0.10 at $100k BTC)
const PUMP_THRESHOLD = 5; // 5% increase = pumping

// Mainnet sBTC contract
const SBTC_CONTRACT = {
  address: 'SM3VDXK3WZZSA84XXFKAFAF15NNZX32CTSG82JFQ4',
  name: 'sbtc-token',
};

if (!PAYMENT_ADDRESS || PAYMENT_ADDRESS.startsWith('SP2XXX')) {
  console.warn('⚠️  Set PAYMENT_ADDRESS in .env to your Stacks mainnet address');
}

// Health check (free)
app.get('/', (req, res) => {
  res.json({
    name: 'Bitcoin Pump Checker',
    version: '1.0.0',
    endpoints: {
      '/': 'This info (free)',
      '/api/bitcoin/pumping': `Is Bitcoin pumping? (${Number(PRICE_SATS)} sats sBTC)`,
    },
    description: `Returns true if BTC price increased >${PUMP_THRESHOLD}% in the last 60 minutes`,
    x402: true,
    payTo: PAYMENT_ADDRESS,
    tokenType: 'sBTC',
    network: 'mainnet',
  });
});

// Payment-gated Bitcoin pump check endpoint
app.get(
  '/api/bitcoin/pumping',
  x402PaymentRequired({
    amount: PRICE_SATS,
    address: PAYMENT_ADDRESS,
    network: 'mainnet',
    resource: '/api/bitcoin/pumping',
    tokenType: 'sBTC',
    tokenContract: SBTC_CONTRACT,
  }),
  async (req, res) => {
    try {
      // Fetch last 2 hours of Bitcoin price data (hourly granularity)
      const response = await axios.get(
        'https://api.coingecko.com/api/v3/coins/bitcoin/market_chart',
        {
          params: {
            vs_currency: 'usd',
            days: 1,
            interval: 'hourly',
          },
        }
      );

      const prices = response.data.prices;

      if (prices.length < 2) {
        return res.status(500).json({ error: 'Insufficient price data' });
      }

      // Current price (last entry)
      const currentPrice = prices[prices.length - 1][1];
      const currentTime = prices[prices.length - 1][0];

      // Find price from ~60 minutes ago
      const oneHourAgoTarget = currentTime - 60 * 60 * 1000;
      let priceOneHourAgo = null;
      let timeOneHourAgo = null;

      for (let i = prices.length - 2; i >= 0; i--) {
        if (prices[i][0] <= oneHourAgoTarget) {
          priceOneHourAgo = prices[i][1];
          timeOneHourAgo = prices[i][0];
          break;
        }
      }

      if (!priceOneHourAgo) {
        // Use oldest available if we don't have 60 min of data
        priceOneHourAgo = prices[0][1];
        timeOneHourAgo = prices[0][0];
      }

      // Calculate percentage change
      const percentChange = ((currentPrice - priceOneHourAgo) / priceOneHourAgo) * 100;
      const isPumping = percentChange >= PUMP_THRESHOLD;

      res.json({
        pumping: isPumping,
        change_percent: Math.round(percentChange * 100) / 100,
        threshold_percent: PUMP_THRESHOLD,
        current_price_usd: Math.round(currentPrice * 100) / 100,
        price_60min_ago_usd: Math.round(priceOneHourAgo * 100) / 100,
        current_time: new Date(currentTime).toISOString(),
        comparison_time: new Date(timeOneHourAgo).toISOString(),
        message: isPumping
          ? `🚀 BITCOIN IS PUMPING! Up ${percentChange.toFixed(2)}% in the last hour!`
          : `Bitcoin is ${percentChange >= 0 ? 'up' : 'down'} ${Math.abs(percentChange).toFixed(2)}% (need >${PUMP_THRESHOLD}% for pump)`,
        paid_with: 'sBTC via x402',
      });
    } catch (error) {
      console.error('Error checking Bitcoin pump:', error.message);
      res.status(500).json({ error: 'Failed to check Bitcoin pump status' });
    }
  }
);

app.listen(PORT, () => {
  console.log(`🚀 Bitcoin Pump Checker running on http://localhost:${PORT}`);
  console.log(`💰 Payment address: ${PAYMENT_ADDRESS}`);
  console.log(`₿ Price per request: ${Number(PRICE_SATS)} sats (sBTC)`);
  console.log(`📈 Pump threshold: ${PUMP_THRESHOLD}%`);
});
