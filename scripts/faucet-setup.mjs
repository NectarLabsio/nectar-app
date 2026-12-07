import fs from 'node:fs'; import os from 'node:os';
import { rpc, Keypair, Horizon, TransactionBuilder, Operation, Asset, Networks, BASE_FEE } from '@stellar/stellar-sdk';
const f = os.homedir() + '/.nectar/faucet-testnet.json';
let kp;
if (fs.existsSync(f)) kp = Keypair.fromSecret(JSON.parse(fs.readFileSync(f)).secret);
else { kp = Keypair.random(); fs.writeFileSync(f, JSON.stringify({ public: kp.publicKey(), secret: kp.secret() }), { mode: 0o600 }); }
const keys = JSON.parse(fs.readFileSync(os.homedir() + '/.nectar/testnet-keys.json'));
const dep = Keypair.fromSecret(keys.deployer);
const h = new Horizon.Server('https://horizon-testnet.stellar.org');
const usdc = new Asset('USDC', dep.publicKey());
try { await h.loadAccount(kp.publicKey()); } catch { await fetch('https://friendbot.stellar.org/?addr=' + kp.publicKey()); }
let a = await h.loadAccount(kp.publicKey());
if (!a.balances.some(b => b.asset_code === 'USDC')) {
  const tx = new TransactionBuilder(a, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET }).addOperation(Operation.changeTrust({ asset: usdc })).setTimeout(60).build();
  tx.sign(kp); await h.submitTransaction(tx);
}
const d = await h.loadAccount(dep.publicKey());
const tx = new TransactionBuilder(d, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET }).addOperation(Operation.payment({ destination: kp.publicKey(), asset: usdc, amount: '1000000' })).setTimeout(60).build();
tx.sign(dep);
const srv = new rpc.Server('https://soroban-testnet.stellar.org');
const sent = await srv.sendTransaction(tx);
if (sent.status === 'ERROR') throw new Error('send failed ' + JSON.stringify(sent.errorResult));
const r = await srv.pollTransaction(sent.hash, { attempts: 30 });
r.hash = sent.hash;
a = await h.loadAccount(kp.publicKey());
console.log('faucet', kp.publicKey(), a.balances.map(b => `${b.asset_code ?? 'XLM'}:${b.balance}`).join(' '), r.hash);
