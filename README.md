# Anonymous message email notifications

The message form posts to `/api/messages`, handled by the Cloudflare Pages Function in `functions/api/messages.js`. The function validates submissions, filters basic bots with a hidden honeypot and a minimum completion time, and sends accepted notes to Resend as plain text. The Resend API key stays on the server.

## Configure Resend

1. Add and verify a sending domain in Resend.
2. Create a Resend API key with sending access for that domain.
3. Choose a `RESEND_FROM_EMAIL` address on the verified domain, for example `Notes <notes@example.com>`.
4. Choose the inbox that should receive messages for `MESSAGE_RECIPIENT_EMAIL`.

## Configure Cloudflare Pages

In **Workers & Pages → your Pages project → Settings → Variables and Secrets**, add these three values as encrypted secrets for both Production and Preview if you use preview deployments:

| Secret | Value |
| --- | --- |
| `RESEND_API_KEY` | The Resend sending API key |
| `RESEND_FROM_EMAIL` | An address on your verified Resend domain |
| `MESSAGE_RECIPIENT_EMAIL` | The inbox that receives notes |

Keep the project root as the Pages root directory so Cloudflare can find the top-level `functions/` folder. For this plain HTML, CSS, and JavaScript site, no build command is needed; set the build output directory to the project root (`.`). Deploy the project through Pages Git integration or with Wrangler Pages so the Functions directory is included. Cloudflare maps `functions/api/messages.js` to `POST /api/messages`.

You can also create each encrypted value with Wrangler, which prompts for the value:

```sh
npx wrangler pages secret put RESEND_API_KEY --project-name YOUR_PAGES_PROJECT
npx wrangler pages secret put RESEND_FROM_EMAIL --project-name YOUR_PAGES_PROJECT
npx wrangler pages secret put MESSAGE_RECIPIENT_EMAIL --project-name YOUR_PAGES_PROJECT
```

Add the secrets before deploying the Function. For local Pages development, put the same keys in an untracked `.dev.vars` file at the project root, then run `npx wrangler pages dev .`.

## Spam protection

The endpoint rejects oversized or malformed requests, invalid field lengths, submissions faster than 2.5 seconds, and filled honeypots. Those checks filter basic automated submissions but do not enforce a per-IP quota. For stronger abuse protection, add a Cloudflare rate-limiting rule for `POST /api/messages` in the zone that serves the Pages site.
