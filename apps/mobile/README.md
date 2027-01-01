# Capybaroar for iPhone

The phone app for approving posts, answering messages, checking the calendar and making a quick post. It's built with Expo and talks to the same server as the web app.

## Run it

You need a Mac with Xcode 26.4 or newer, or an Expo account to build in the cloud.

```bash
npm install
npx expo run:ios
```

To point it at another server, set `EXPO_PUBLIC_APP_URL` first. In a browser (`npx expo start --web`) you can check how screens look. Alerts, the secure store and the iPhone's time picker only work on a phone.

## Before the first real build

1. The app is under our current Apple team. If it moves to another one, set `APPLE_TEAM_ID` on the server. Apple checks it against `/.well-known/apple-app-site-association`, which saved passwords and the first builds' sign-in use. Sign-in itself comes back on `capybaroar://signed-in` and needs no check.
2. Builds are made on GitHub's Macs (`.github/workflows/iphone.yml`): Actions, iPhone app, Run workflow. The Expo project `sayhallelujah/capybaroar` is only used to deliver alerts.
3. Put the server part live first. The app can't sign in without it.

## Where things are

| Folder | What's in it |
|---|---|
| `src/app` | One file for each screen |
| `src/ui` | Colors, type, icons and shared parts |
| `src/lib/rules.ts` | The app's rules without the phone, tested in `tests/phone-app.test.ts` |
| `src/lib` | Sign-in, calls to the server, uploads and alerts |

Check the code with `npm run typecheck` here, and `npm run lint` and `npm test` from the top folder.

## Drawings

`src/ui/Figure.tsx` shows the web app's line figures, the capybara included, in a small web view with no network. They're bundled into `src/ui/figureDoc.ts`. After changing `figures/entry.ts`, `src/vendor/hairline` or `src/lib/pixels.ts`, run `node figures/build.mjs`. A new web view or other native package needs a new build, not only an update.

## Good to know

- An approval waits 5 seconds on the phone before it's sent, so Undo never has to take back a scheduled post.
- Posts that also go to YouTube are changed and approved on the web.
- Accounts are connected in the app: the network's sign-in returns to our server, which hands the app a sealed code, and only the person who started it can finish (`src/lib/mobile/connect.ts`). YouTube is connected on the web, because its sign-in comes back without our state.
- New screens reach phones without a build: every deploy packs the app's code (`ops/phone-update.mjs`), and phones fetch it from `/api/mobile/updates` as they open, for the next start. A change to what's built in (a package with iPhone code, `app.json`, an icon) needs a new build: raise `runtimeVersion` in `app.json` and the hash in `tests/phone-updates.test.ts`, which fails until you do. To see an update arrive on a simulated iPhone: Actions, iPhone app, Try an update.
- Plans are bought through the App Store (`src/lib/store.ts`). Our server checks Apple's signature and turns the plan on (`src/lib/apple.ts`), and Apple's own messages to `/api/apple/notifications` keep it right. Prices come from App Store Connect, never from here. A workspace pays through Apple or Stripe, one at a time.
- When a workspace requires two-factor sign-in, a phone signed in without a code is signed out.
- A suggested reply uses AI credits, so the app only asks for one when someone taps the button.

**Running cost:** Apple keeps 15% of plans sold in the app with the Small Business Program, and 30% without it. Apple's membership is $99 a year, about $8 a month, with 50 teams or 500. Expo's free plan should cover 50 teams, and 500 teams may need the paid plan at about $19 a month. Check current prices before you build.
