import { generateSecretKey, generateWallet, getStxAddress } from '@stacks/wallet-sdk';

const mnemonic = generateSecretKey(256);
const wallet = await generateWallet({ secretKey: mnemonic, password: '' });

const account = wallet.accounts[0];
const privateKey = account.stxPrivateKey;
const address = getStxAddress({ account, transactionVersion: 22 }); // 22 = mainnet

console.log('=== NEW WALLET WITH SEED PHRASE ===\n');
console.log('Seed Phrase (24 words):');
console.log(mnemonic);
console.log('\nPrivate Key:', privateKey);
console.log('Address (mainnet):', address);
console.log('\n⚠️  SAVE YOUR SEED PHRASE - this is the only time it will be shown!');
