# Free deployment: Cloudflare Pages + Supabase

This restaurant app needs a database and authentication service, so a static-only host is not enough. The free tiers of Supabase and Cloudflare Pages cover this project.

## 1. Create your own Supabase project

1. Create a free project at https://supabase.com/dashboard.
2. In **SQL Editor**, run the two SQL files in `supabase/migrations/` in filename order.
3. In **Authentication > Providers > Email**, enable Email. Set email confirmation according to your preference (turn it off while testing if you want immediate sign-in).
4. In **Authentication > URL Configuration**, add your future Cloudflare URL to both **Site URL** and **Redirect URLs**. Add `http://localhost:3000` for local testing as well.
5. In **Project Settings > API**, copy the Project URL, publishable key, and secret/service-role key.

## 2. Test locally

Install Node.js 20+ and run:

```powershell
Copy-Item .env.example .env
# Fill in .env with your own values. Never commit the service-role key.
npm install
npm run dev
```

## 3. Publish at no cost with Cloudflare Pages

1. Create a GitHub repository, commit this folder (excluding `.env`), and push it.
2. In Cloudflare Dashboard, go to **Workers & Pages > Create > Pages > Connect to Git**.
3. Select the repository. Cloudflare detects the TanStack Start configuration from this project.
4. Set build command to `npm run build`; use Node.js 20+.
5. Add these environment variables in **Settings > Environment variables** for both Preview and Production:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (secret; do not expose it in Git)
6. Deploy. Copy the generated `*.pages.dev` URL into Supabase Auth URL Configuration, then redeploy once.

## Customer and admin workflow

- Customers can browse the menu and add items, but Checkout sends them to Sign up / Sign in first. After authentication they return to Checkout and can place cash-on-delivery orders.
- Customers see their own order history and delivery status at **My account**.
- The owner dashboard is only at `/admin`; normal accounts cannot access it.
- For the first owner account, assign the `admin` role in Supabase SQL Editor after signing up:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where email = 'YOUR_OWNER_EMAIL@example.com'
on conflict (user_id, role) do nothing;
```

Do not make the first customer who signs up an admin. The old self-claim button has been removed to keep customer accounts separate from restaurant staff.
