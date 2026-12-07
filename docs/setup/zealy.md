# Zealy quest: "Claim your web3.toys page"

Zealy calls `https://web3.toys/api/zealy/page-claimed` (api/zealy/page-claimed.js)
when a player submits the quest. It passes when the player's X account (the one
connected on Zealy) owns a web3.toys page that is published and has a photo and
a bio.

## 1. Supabase

SQL Editor, New query: paste `supabase/027_zealy.sql`, Run. This makes the
`zealy_claims` log and the `zealy_verified` list.

## 2. Vercel

Settings, Environment Variables, Add:

- Key: `ZEALY_API_KEY`
- Value: the key (never paste it in chat or in the code)
- Environments: Production (and Preview if you test there)
- Mark it Sensitive.

`SUPABASE_URL` and `SUPABASE_SECRET_KEY` are already set for the other
functions. Then Deployments, the latest one, Redeploy, so the new key is used.

## 3. Zealy

Quest, Add task, API:

- Endpoint: `https://web3.toys/api/zealy/page-claimed`
- API key: the same `ZEALY_API_KEY` value
- Require the player to connect X (Twitter) on Zealy.

## Answers the player sees

| Case | Status | Message |
|---|---|---|
| Wrong or no API key | 400 | Invalid request |
| No X on Zealy | 400 | Connect your X account on Zealy first, then claim again. |
| No claimed page | 400 | No web3.toys page found for @username. Claim yours at web3.toys/my-page with this same X account, then try again. |
| Not published, or no photo or bio | 400 | Your page is claimed but not finished. Add a photo and bio and publish it at web3.toys/my-page. |
| All good | 200 | Page verified: web3.toys/@handle |

## Who passed (for FOUNDER90)

Supabase, SQL Editor:

```sql
select * from public.zealy_verified order by verified_at;
```

Every call, passed or not: `select * from public.zealy_claims order by created_at desc;`
