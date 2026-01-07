import axios from 'axios';
import { withPaymentInterceptor, privateKeyToAccount } from 'x402-stacks';

// Wallet private key (from seed phrase)
const PRIVATE_KEY = '9cba284d7b3c0cd882bae05a79fa2e3fff221be9bbbb2e598120267417b53e1b01';

// Endpoint to register
const ENDPOINT = {
  url: 'https://finals-international-warning-tba.trycloudflare.com',
  path: '/api/bitcoin/pumping',
  name: 'Bitcoin Pump Checker',
  description: 'Check if Bitcoin is pumping (>5% gain in 60 min). Paid with sBTC.',
  category: 'crypto',
};

async function register() {
  console.log('🔐 Creating payment account...');
  const account = privateKeyToAccount(PRIVATE_KEY, 'mainnet');
  console.log(`   Address: ${account.address}`);

  console.log('\n📝 Registering endpoint on stx402.com...');
  console.log(`   URL: ${ENDPOINT.url}${ENDPOINT.path}`);

  const api = withPaymentInterceptor(
    axios.create({ baseURL: 'https://stx402.com' }),
    account
  );

  try {
    const response = await api.post('/api/registry/register', ENDPOINT);
    console.log('\n✅ Registration successful!');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error) {
    if (error.response) {
      console.error('\n❌ Registration failed:', error.response.status);
      console.error(JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('\n❌ Error:', error.message);
    }
  }
}

register();
