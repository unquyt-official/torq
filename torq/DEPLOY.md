# Putting Torq online

A step-by-step checklist for going live on **Vercel** (hosting) with the **Supabase** project you already use (database and logins). It takes about an hour the first time.

## 1. Before you start

- A **GitHub** account with this repository pushed to it (private is fine).
- A **Vercel** account (sign in with GitHub). The free Hobby plan is enough to test; use **Pro** once real gyms pay you, because Hobby is for non-commercial use.
- Your Supabase project (`torq`, Mumbai region).

## 2. Database connection for Vercel

Vercel starts many short-lived servers, so the app should use Supabase's **transaction pooler** (port **6543**) in production. Migrations still use the session connection.

In Supabase: **Project Settings → Database → Connection string**.

| Variable | Value on Vercel |
| --- | --- |
| `DATABASE_URL` | Transaction pooler, port **6543**, ending in `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Session pooler, port **5432** (same as your `.env`) |

Keep your local `.env` as it is.

## 3. Create the Vercel project

1. Vercel → **Add New → Project** → import the repository.
2. **Root Directory:** `torq`.
3. Framework is detected as Next.js. The build command comes from `vercel.json` (`npm run vercel-build`), which also applies any new database migrations.
4. Add the **environment variables** below, then **Deploy**.

| Variable | Where it comes from | Required |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | Yes |
| `DATABASE_URL` | See section 2 | Yes |
| `DIRECT_URL` | See section 2 | Yes |
| `SUPABASE_SECRET_KEY` | Supabase → API Keys → Secret keys | Yes |
| `CRON_SECRET` | Any long random string you make up | Yes |
| `ANTHROPIC_API_KEY` | platform.claude.com → API keys | For the AI Coach |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay → Account & Settings → API Keys | To bill gyms |
| `RAZORPAY_WEBHOOK_SECRET` | The secret you choose in step 5b | To bill gyms |
| `PLATFORM_ADMIN_EMAILS` | Your own login email (comma-separate several) | For /admin |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE`, `WHATSAPP_TEMPLATE_LANG` | Your WhatsApp Business provider | Optional |

Type secrets straight into Vercel. Never paste them into chat or commit them.

## 4. Point Supabase logins at the new address

Supabase → **Authentication → URL Configuration**:

- **Site URL:** your Vercel address, e.g. `https://torq-yourname.vercel.app` (or your own domain later).
- **Redirect URLs:** add `https://<your address>/**`.

Without this, password-reset emails link back to localhost.

## 5. Daily fee check

`vercel.json` runs `/api/cron/daily` every day at **6:00 AM IST**. It marks overdue fees, starts grace periods, deactivates members after the grace days and queues WhatsApp reminders. Vercel sends `CRON_SECRET` automatically, so nothing else is needed. You can see each run under **Vercel → Project → Settings → Cron Jobs**.

## 5b. Razorpay (gyms paying Torq)

1. Create a Razorpay account and finish its business verification (KYC). Subscriptions must be enabled on your account; ask Razorpay support if the Subscriptions menu is missing.
2. Start with **Test mode** keys (`rzp_test_...`) to try everything without real money.
3. **Webhooks → Add new webhook**:
   - URL: `https://<your address>/api/razorpay/webhook`
   - Secret: make up a long random string and put the same value in `RAZORPAY_WEBHOOK_SECRET`.
   - Events: all `subscription.*` events (authenticated, activated, charged, pending, halted, cancelled, completed, resumed).
4. Torq creates the Razorpay plans by itself the first time a gym picks one. Prices live in `src/lib/saas.ts`.
5. In test mode, pick a plan on **Owner → Billing** and pay with Razorpay's test UPI/card. The gym should show "Pro plan, billed monthly" within a few seconds.
6. When it works, switch to **Live** keys, add a live webhook the same way, and redeploy.

## 5c. Demo gym and admin page

- `/demo` lets visitors log in to a sample gym with one click. It's built automatically the first time someone opens it and rebuilt every morning by the daily job. It needs only `SUPABASE_SECRET_KEY`.
- `/admin` (for the emails in `PLATFORM_ADMIN_EMAILS`) shows every gym, its plan, trial and revenue, referral refunds to make, and a **Reset demo gym** button.

## 6. Your own domain (optional)

Vercel → Project → **Settings → Domains** → add e.g. `app.torq.in`, and follow the DNS instructions from your domain seller. Update the Supabase Site URL (step 4) to match.

Each gym's sign-up page is already at `/join/<gym-slug>`. Separate addresses per gym (`powerhouse.torq.in`) need a domain with a wildcard record; that can come after the pilot.

## 7. Backups

- **Supabase Pro** (about $25/month) keeps **daily backups for 7 days** that you can restore from the dashboard. Switch to Pro before a real gym relies on Torq.
- On the **Free** plan, take your own copy at least weekly from a computer with PostgreSQL tools installed:

  ```sh
  pg_dump "$DIRECT_URL" --no-owner --format=custom --file=torq-$(date +%F).dump
  ```

  Keep these files somewhere safe (not in the repository: they contain member data).

## 8. Check it works

After the first deploy, on your phone:

- [ ] Open the address, log in as an owner, and see the Overview.
- [ ] **Add to Home screen** (Chrome menu on Android, Share button on iPhone Safari). Torq opens full-screen with its own icon.
- [ ] Settings → Branding: upload the gym logo and pick a colour; it shows in the header and on `/join/<slug>`.
- [ ] Print the check-in poster (Check-in page) and scan it with a member's phone.
- [ ] Add a membership as "Not paid yet", pay by UPI as the member, then **Mark paid** as the owner and open the invoice.
- [ ] Turn on airplane mode briefly: an "offline" bar appears, and the page finishes loading when signal returns.

## 9. Pilot with a gym

1. Create the gym's owner account and gym (your sign-up flow), then fill in **Settings**: UPI ID, GSTIN if any, logo, colour, grace days.
2. Add membership plans and the gym's trainers.
3. Import or add the first 10–20 members; give them the join link or create their logins.
4. Print and stick up the check-in poster.
5. Check in with the owner after week 1 and week 4: what do they use, what's missing, would they pay?
