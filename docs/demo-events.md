# Fictional event catalogue (development only)

20 reserved, clearly labeled test events: two per supported Jamaican destination,
eight categories, rolling Jamaica-local dates, free and paid sample prices, fictional
venues and original typographic sample posters. No ticket links or real organizers.

## Preview with no database writes

From the event-first feature branch, run:

```bash
npm ci
npm run dev:events
```

Open the local homepage and /events. This mode substitutes only the event catalogue
with fixtures. Listings, authentication and the other Supabase integrations keep using
the application's normal configuration. All test event cards are labeled [DEMO] and
the artwork says NOT A REAL EVENT. Stop the server and run normal `npm run dev` to
restore real events. Production builds never activate preview, even if the flag is set.

## Optional local Supabase seed

With a local Supabase instance already running and the existing event migration applied,
obtain its LOCAL service-role key from `supabase status`. Set the following shell
variables (do not commit secrets or put the service-role key in NEXT_PUBLIC variables):

```bash
export TOURZ_LOCAL_SUPABASE_URL=http://127.0.0.1:54321
export TOURZ_LOCAL_SUPABASE_SERVICE_ROLE_KEY='your-local-service-role-key'
npm run seed:events
```

The script rejects hosted URLs, redirects, missing credentials and production mode.
It only writes reserved demo IDs after checking for collisions. Rerun to refresh
dates in the local database without accumulating duplicates. Configure your normal
local app Supabase URL/publishable key to point to that instance and use `npm run dev`.
Do not deploy local seed records or run a seed against a hosted database. No migrations
or RLS changes are needed; no ticket purchases are supported for test events.
