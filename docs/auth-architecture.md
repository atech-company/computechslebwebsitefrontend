# Customer authentication

Shopper sessions live on the Next.js domain. WooCommerce REST keys stay server-side and are never used as customer credentials.

## Flows

1. **Email register / login** — BFF creates or looks up a WC customer and stores a password hash in customer meta (`_computechs_password`). A signed httpOnly cookie (`computechs_session`) is issued.
2. **Google** — `/api/auth/google` starts OAuth with state validation and PKCE; `/api/auth/google/callback` accepts only a verified Google email, then creates or links the WC customer by email.
3. **Phone** — `/api/auth/phone/send` stores a hashed OTP and sends SMS via Twilio. `/api/auth/phone/verify` creates or logs in the customer. Without Twilio, local development returns the OTP in the JSON body.

## Security

- HTTP-only, Secure (production), SameSite=Lax session cookie
- Rate limits on register, login, and OTP routes
- No secrets in client bundles
- Order history remains customer-scoped and uncached (follow-up)

## Google Cloud setup

Create an OAuth 2.0 Client ID with application type **Web application**. Configure:

- Authorized JavaScript origin: `https://computechsleb.com`
- Production redirect URI: `https://computechsleb.com/api/auth/google/callback`
- Local redirect URI: `http://localhost:3000/api/auth/google/callback`

Set the OAuth consent screen app name and support email, add the scopes `openid`, `email`, and `profile`, and add test users while the app is in testing mode. Store the generated values only in server-side environment variables:

```dotenv
AUTH_GOOGLE_CLIENT_ID=
AUTH_GOOGLE_CLIENT_SECRET=
```

The redirect URI is pinned to `NEXT_PUBLIC_SITE_URL` outside local development so forwarded host headers cannot change the production callback URL.
