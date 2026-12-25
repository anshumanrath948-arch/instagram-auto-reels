const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');
const Razorpay = require('razorpay');

const { RAZORPAY_KEY_ID: KEY, RAZORPAY_KEY_SECRET: SECRET,
  TURN_URL, TURN_USER, TURN_PASS, PORT = 3000 } = process.env;
const VIP_PAISE = 9900, VIP_MS = 30 * 864e5;
const rzp = KEY && SECRET ? new Razorpay({ key_id: KEY, key_secret: SECRET }) : null;
const hmac = s => crypto.createHmac('sha256', SECRET || '').update(s).digest('hex');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const isVip = t => {
  const [exp, sig] = String(t || '').split('.');
  return !!SECRET && +exp > Date.now() && same(sig || '', hmac('vip:' + exp));
};

const app = express();
app.use(express.json());
// Only these files are public, so server.js is never served
app.get('/', (q, r) => r.sendFile(path.join(__dirname, 'index.html')));
app.get('/legal', (q, r) => r.sendFile(path.join(__dirname, 'legal.html')));
app.get('/config', (q, r) => {
  const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
  if (TURN_URL) iceServers.push({ urls: TURN_URL, username: TURN_USER, credential: TURN_PASS });
  r.json({ iceServers, key: rzp ? KEY : null });
});
app.post('/create-order', async (q, r) => {
  if (!rzp) return r.status(503).json({ error: 'Payments are not set up' });
  try { r.json(await rzp.orders.create({ amount: VIP_PAISE, currency: 'INR' })); }
  catch { r.status(502).json({ error: 'Could not create the order' }); }
});
app.post('/verify', async (q, r) => {
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = q.body || {};
  if (!rzp || !o || !p || !same(String(s), hmac(`${o}|${p}`))) return r.status(400).json({ error: 'Payment not verified' });
  try {
    const pay = await rzp.payments.fetch(p);
    if (pay.status !== 'captured' || pay.order_id !== o || pay.amount !== VIP_PAISE) throw 0;
    const exp = pay.created_at * 1000 + VIP_MS; // replaying a payment cannot extend it
    r.json({ token: `${exp}.${hmac('vip:' + exp)}` });
  } catch { r.status(400).json({ error: 'Payment not completed' }); }
});

const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e5 });
let queue = [];
const reports = new Map(); // ip -> set of reporter ips; resets on restart
const banned = ip => (reports.get(ip)?.size || 0) >= 3;

function leave(s) {
  queue = queue.filter(x => x !== s);
  const p = s.partner;
  if (p) { s.partner = p.partner = null; p.emit('left'); }
}
const fits = (a, b) =>
  a !== b && !a.blocked.has(b.ip) && !b.blocked.has(a.ip) &&
  (a.want === 'any' || a.want === b.gender) && (b.want === 'any' || b.want === a.gender);

io.on('connection', s => {
  s.ip = String(s.handshake.headers['x-forwarded-for'] || s.handshake.address).split(',')[0].trim();
  s.blocked = new Set();
  let last = 0;
  s.on('start', d => {
    if (banned(s.ip)) return s.emit('notice', 'You are blocked because of reports.');
    if (!d?.adult) return;
    leave(s);
    s.gender = ['male', 'female'].includes(d.gender) ? d.gender : 'other';
    s.want = isVip(d.token) && ['male', 'female'].includes(d.want) ? d.want : 'any';
    const p = queue.find(x => fits(s, x));
    if (!p) { queue.push(s); return s.emit('waiting'); }
    queue = queue.filter(x => x !== p);
    s.partner = p; p.partner = s;
    p.emit('matched', { initiator: false });
    s.emit('matched', { initiator: true });
  });
  s.on('signal', d => s.partner?.emit('signal', d));
  s.on('chat', t => {
    if (typeof t !== 'string' || !s.partner || Date.now() - last < 400) return;
    last = Date.now();
    s.partner.emit('chat', t.slice(0, 500));
  });
  s.on('report', () => {
    const p = s.partner;
    if (!p) return;
    s.blocked.add(p.ip);
    reports.set(p.ip, (reports.get(p.ip) || new Set()).add(s.ip));
    console.log('REPORT', new Date().toISOString(), p.ip);
    leave(s);
    if (banned(p.ip)) p.disconnect(true);
  });
  s.on('stop', () => leave(s));
  s.on('disconnect', () => leave(s));
});
server.listen(PORT, () => console.log('VibeChat on ' + PORT));
