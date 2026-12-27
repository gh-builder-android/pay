// The backend is wherever this script was loaded from.
const BNPAY_BACKEND = new URL(document.currentScript.src).origin;

async function bnpayBuy(product) {
  const res = await fetch(BNPAY_BACKEND + '/buy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product }),
  });
  const data = await res.json();
  if (!res.ok) return alert('পেমেন্ট শুরু করা যায়নি: ' + res.status + ' ' + (data.error || ''));
  localStorage.setItem('bnpay_order', data.id);
  location.href = data.pay_url;
}

// Returns { status, product } for the last order, or null.
async function bnpayCheck() {
  const id = localStorage.getItem('bnpay_order');
  if (!id) return null;
  const res = await fetch(BNPAY_BACKEND + '/order?id=' + id);
  return res.ok ? res.json() : null;
}