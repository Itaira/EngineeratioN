# Deploy

The next task extends this page with hosting, the cron schedule and the cloud store. For now it holds what the installable app and the morning notification need.

## Environment variables

| Variable | Used for |
|---|---|
| `ANTHROPIC_API_KEY` | Every model call ([AI and budget](ai-and-budget.md)). |
| `APP_PASSCODE`, `SESSION_SECRET` (at least 32 characters) | The passcode gate ([auth](auth.md)). |
| `CRON_SECRET` | Bearer token for `GET /api/cron/daily` ([daily drop](daily-drop.md)). |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | The morning notification (below). All three are needed: with any missing, Settings says notifications are not configured (no public key) or `notifyDropReady` sends nothing and returns 0. |

## Morning notification keys

No VAPID keys are committed. Generate a pair once, at deployment:

```
npx web-push generate-vapid-keys
```

Set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` from its output, and `VAPID_SUBJECT` to a `mailto:you@example.com` address or an `https:` URL that identifies the app to push services. Keep the private key secret. The public key reaches the browser only through the Settings page (a server-rendered prop), so there is no `NEXT_PUBLIC_` variable. Changing the keys later invalidates every saved subscription: turn the notification off and on again in Settings.

## Checking it on the phone

Push needs HTTPS (the Vercel URL is). On iPhone, notifications only work once the app is added to the Home Screen (Share, then Add to Home Screen) and opened from there; Today shows a hint until then. Then open Settings, turn on "Morning notification", allow the prompt, and use Settings' "Generate today's drop" with a fresh date or wait for the cron: the notification arrives when a run builds Spark. To check offline: open Today and a lesson, switch to airplane mode and reopen them from the Home Screen icon. Log out clears the saved pages ([auth](auth.md)).
