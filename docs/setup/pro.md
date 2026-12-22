# Pro membership and promo codes: setup

About 20 minutes. Do the parts in order. Never paste a secret key into a
chat: secret keys go only into the Supabase, Vercel or Razorpay forms.

## Part 1: the database (2 minutes)

1. Supabase, **SQL Editor**: run `supabase/017_ops.sql` again (safe to run
   again; it teaches the admin to-do list about Pro).
2. Then paste `supabase/026_pro.sql` and press **Run**. It is safe to run
   again.

This creates the Pro tables and the two codes ZEALY30 and TASKON30 (30 days,
up to 1,000 claims each, open from 3 December 2026 00:00 to 14 December 2026
23:59 India time).

The creator giveaway code (30 days, 100 claims, 30 December 2026 to
31 January 2027) is separate, in `supabase/028_creator_code.sql`. This
repository is public, so put the real code in only when you run it, and only
once the giveaway is approved. Its rules are at `/giveaway-rules/`.

## Part 2: the two Razorpay plans (5 minutes)

Razorpay charges Pro as a subscription, so it needs a "plan" for each price.

1. Razorpay Dashboard, **Subscriptions**, **Plans**, **Create plan**.
2. Monthly plan: billing every **1 month**, currency **USD**, amount **4.99**,
   name "web3.toys Pro monthly". Save and copy its plan id (starts `plan_`).
3. Yearly plan: billing every **1 year**, currency **USD**, amount **39**,
   name "web3.toys Pro yearly". Copy its plan id.
4. Check **Settings**, **Payment methods**: **International cards** must be on
   (you already use USD for the other products).

Make the plans in **test mode** first, then again in **live mode** (plans
are separate in each mode).

## Part 3: Supabase secrets and the new function (5 minutes)

1. Supabase, **Edge Functions**, **Secrets**: add
   - `RAZORPAY_PLAN_MONTHLY` = the monthly plan id
   - `RAZORPAY_PLAN_YEARLY` = the yearly plan id

   (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `SERVICE_KEY` are already
   there from the other payments.)
2. **Edge Functions**, **Deploy a new function** named `pro-subscribe`, paste
   `supabase/functions/pro-subscribe/index.ts`, Deploy, then switch OFF
   **Verify JWT**.
3. Open `razorpay-webhook`, replace the code with
   `supabase/functions/razorpay-webhook/index.ts`, Deploy.
4. Razorpay, **Settings**, **Webhooks**, edit your webhook and also tick:
   `subscription.activated`, `subscription.charged`, `subscription.cancelled`,
   `subscription.halted`, `subscription.completed`. Save.

## Part 4: Vercel (1 minute)

Nothing new if `CERT_SECRET`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are
already set in Vercel (they are, for certificates and the release lock).
The early-access pass for new toys is signed with `CERT_SECRET`.

## Part 5: the Pro Telegram room (2 minutes)

1. In Telegram, make a private group or channel for Pro players and create
   an invite link (Invite links, Create a new link). Requests to join with
   admin approval is safest.
2. Admin, **★ Pro** tab, paste the link (it starts `https://t.me/`), Save.
   Only Pro players see it, on their My Progress page.

## How it works (for reference)

- A player is Pro when they have an active membership whose end date is in
  the future. This is checked on the server every time, never only in the
  browser.
- Early access: from 10:00 India time the day before a toy's release date,
  Pro players can open it. The server lock (`middleware.js`) checks a signed
  pass that `/api/pro-pass` gives Pro players.
- 2x coins: the database doubles every coin award for Pro players.
- Quiz retries: free players get one attempt per quiz per day (India time),
  Pro players unlimited. For logged-in players the server counts attempts;
  for visitors who are not logged in, the browser does.
- Testing tasks: Pro players see new paid tests 24 hours before everyone
  else and can start them straight away.
- Free monthly pick: one book or full report per calendar month (India time).
  The list of what counts is the `pro_free_products` table (now: full toy
  reports and the launch report). Add a book there once it is on sale.
- Promo codes: one per X account, ever. If the player already has paid Pro,
  the free days start after it ends (and move back with each renewal).
- Cancelling: the player presses **Stop renewing** on My Progress. Razorpay
  stops at the end of the paid period; Pro stays on until then.

## Test it (Razorpay test mode)

See the test steps in the message that came with this change, or:

1. Monthly: log in, open `/pro/`, **Go Pro monthly**, pay with a Razorpay
   test card. My Progress shows "Pro until ..." and "Paid monthly".
2. Yearly: same with a second account and **Go Pro yearly**.
3. ZEALY30: log in with X, open `/claim/`, enter `ZEALY30` (from 3 December;
   before that it says when it opens). Pro shows 30 days, source ZEALY30.
4. Second code: same X account, enter `TASKON30`: it says this X account has
   already redeemed a code.
5. Early access: on the day before a scheduled toy, after 10:00 India time,
   a Pro player sees "★ Pro early" on its card and can play; a free player
   sees "★ Play it now with Pro".
6. Quiz limits: as a free player, finish a quiz, then try it again: it says
   come back tomorrow. As Pro, retry straight away.
