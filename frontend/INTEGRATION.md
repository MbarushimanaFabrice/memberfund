# Frontend and backend integration

## Run it

```powershell
# Everything, website included (from D:\digitalcoperative-main)
docker compose up -d          # http://localhost:5173, reloads when you edit frontend/src
```

The browser only talks to `localhost:5173`, the `edge` container. It sends `/api/**` and
`/files/**` to the backend and everything else to the website, so the refresh cookie is
first-party and no CORS setup is needed.

To run the frontend outside Docker instead, free port 5173 first:
```powershell
docker compose stop edge web
cd frontend; npm install; npm run dev   # proxies /api to API_PROXY_TARGET (default http://localhost:4000)
```

Emails sent in development (verification, invitations, password reset) appear in Mailpit at
http://localhost:8025.

## Demo accounts

| Account                   | Password            | Portal                        |
| ------------------------- | ------------------- | ----------------------------- |
| jean-bosco@coop.rw        | Demo1234!           | Admin                         |
| eric@coop.rw              | Demo1234!           | Secretary                     |
| aline@coop.rw             | Demo1234!           | Member                        |
| claudette@twigire.rw      | Demo1234!           | Admin of a second cooperative |
| platform@memberfund.local | ChangeMe-Platform-1 | Platform                      |

These are for local development only.

## Where things live

| Path                      | Purpose                                                           |
| ------------------------- | ----------------------------------------------------------------- |
| `src/lib/api/client.ts`   | HTTP client, error handling, token renewal, uploads, downloads    |
| `src/lib/api/hooks.ts`    | `useApi`, `usePaged`, `useAction`, `useMoney`, `useToday`         |
| `src/lib/api/types.ts`    | Response types. Written by hand: update them when the API changes |
| `src/lib/auth/session.ts` | Session, login, logout, cooperative switching, permissions        |
| `src/lib/files.ts`        | PDF downloads and background export jobs                          |
| `src/components/app/`     | Shared forms, dialogs and loading/error states                    |
| `src/routes/`             | One file per page                                                 |

## Rules to keep when adding a screen

- Money from the API is an integer in minor units. Show it with `useMoney()`, send it with `toMinor()`.
- Send an idempotency key with every request that moves money (`idempotent(key)`).
- Hide actions the user cannot perform with `useCan("permission.key")`. The API enforces it anyway.
- The access token is held in memory only. Do not put it in `localStorage`.

## Differences from `backend/docs/integration-plan.md`

- Route protection is a client-side `Guard` component, not `beforeLoad`.
- `/admin` is open to any staff member with the matching permissions, so custom roles work.
- Response types are hand-written instead of generated, because the OpenAPI file has no response schemas.
- Forms use native `FormData` rather than react-hook-form with zod.

## Not available yet

- Google sign-in is disabled until `VITE_GOOGLE_CLIENT_ID` is set.
- SMS and in-app messaging are marked "coming soon".
- Annual pricing was removed: the API has monthly and free plans only.
- Members cannot pick a loan guarantor online. If a cooperative requires one, the page says so.

## Checks

```powershell
npx tsc --noEmit -p tsconfig.json
npm run build
```

`npm run lint` reports formatting problems in files that predate the integration.
