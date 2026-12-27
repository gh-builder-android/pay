# BNPay Shop টেমপ্লেট

## নতুন প্রজেক্ট চালু করা
1. নাম ঠিক করুন, যেমন `myshop`। লিংক হবে `https://myshop.muhammedomor-dev.workers.dev`
2. BNPay অ্যাডমিনে নতুন প্রজেক্ট বানান:
   - Webhook URL: `https://myshop.muhammedomor-dev.workers.dev/webhook`
   - Redirect domain: `myshop.muhammedomor-dev.workers.dev`
3. Repo → Settings → Secrets and variables → Actions
   - **Secrets:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `BNPAY_API_KEY`, `BNPAY_WEBHOOK_SECRET`
   - **Variables:** `WORKER_NAME` (যেমন `myshop`)
4. Actions → Deploy → Run workflow

Cloudflare token: "Edit Cloudflare Workers" টেমপ্লেট দিয়ে বানান।

## বদলানোর জায়গা
- পণ্য ও দাম: `src/worker.js` এর `PRODUCTS`
- পেজের ডিজাইন: `public/index.html`

## অন্য সাইটে বাটন বসাতে
- Variable `SITE_URL` দিন (https), আর ওই ডোমেইন BNPay প্রজেক্টের redirect domain-এ যোগ করুন
- সাইটে: `<script src="https://myshop.muhammedomor-dev.workers.dev/bnpay.js"></script>`
- বাটন: `<button onclick="bnpayBuy('premium')">Buy</button>`
