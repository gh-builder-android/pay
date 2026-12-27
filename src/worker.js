// BNPay template backend. Edit only PRODUCTS and onPaid().
const PRODUCTS = {
  test: '10.00',
  premium: '100.00',
  donate: '50.00',
};

async function onPaid(order, env) {
  // Runs after a verified payment. Add your own work here (email, database ...).
  console.log('PAID', order.id, order.metadata?.product, order.amount_bdt);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const siteUrl = env.SITE_URL || url.origin + "/";
    const site = new URL(siteUrl);
    const cors = {
      'Access-Control-Allow-Origin': site.origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    const json = (data, status = 200) => Response.json(data, { status, headers: cors });
    const api = (path, init = {}) =>
      fetch(env.BNPAY_URL + '/api/v1' + path, {
        ...init,
        headers: { Authorization: `Bearer ${env.BNPAY_API_KEY}`, 'Content-Type': 'application/json' },
      });

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    // 1) Create an order. The price comes from PRODUCTS, never from the browser.
    if (url.pathname === '/buy' && req.method === 'POST') {
      const { product } = await req.json().catch(() => ({}));
      if (!Object.hasOwn(PRODUCTS, product)) return json({ error: 'unknown_product' }, 400);
      const res = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          amount: PRODUCTS[product],
          external_ref: crypto.randomUUID(),
          redirect_url: siteUrl,
          metadata: { product },
        }),
      });
      const order = await res.json();
      if (!res.ok) return json({ error: order.error }, 502);
      return json({ id: order.id, pay_url: order.pay_url });
    }

    // 2) Ask BNPay whether an order is paid.
    if (url.pathname === '/order' && req.method === 'GET') {
      const id = url.searchParams.get('id') || '';
      if (!/^ord_[a-f0-9]{20,40}$/.test(id)) return json({ error: 'bad_id' }, 400);
      const res = await api('/orders/' + id);
      if (!res.ok) return json({ error: 'not_found' }, 404);
      const order = await res.json();
      return json({ status: order.status, product: order.metadata?.product });
    }

    // 3) Webhook from BNPay.
    if (url.pathname === '/webhook' && req.method === 'POST') {
      const body = await req.text();
      if (!(await verify(req.headers, body, env.BNPAY_WEBHOOK_SECRET))) {
        return new Response('invalid', { status: 401 });
      }
      const data = JSON.parse(body);
      // Same webhook can arrive twice: the KV binding "ORDERS" prevents double delivery.
      if (env.ORDERS && (await env.ORDERS.get(data.order_id))) return new Response('ok');
      await onPaid({ ...data, id: data.order_id }, env);
      if (env.ORDERS) await env.ORDERS.put(data.order_id, body);
      return new Response('ok');
    }

    return new Response('not found', { status: 404 });
  },
};

async function verify(headers, body, secret) {
  const ts = headers.get('X-BNPay-Timestamp') || '';
  const sig = (headers.get('X-BNPay-Signature') || '').replace('sha256=', '');
  if (!secret || !/^[0-9a-f]{64}$/.test(sig)) return false;
  if (!(Math.abs(Date.now() / 1000 - Number(ts)) <= 300)) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const bytes = new Uint8Array(sig.match(/../g).map((h) => parseInt(h, 16)));
  return crypto.subtle.verify('HMAC', key, bytes, enc.encode(`${ts}\n${body}`));
}
