# Customer App (Expo + TypeScript)

## Setup
```bash
npx create-expo-app@latest customer --template default   # then delete its sample app/ and components/
cd customer
npx expo install expo-router expo-location expo-secure-store expo-crypto expo-notifications \
  react-native-maps react-native-safe-area-context react-native-screens
npm i @tanstack/react-query zustand laravel-echo pusher-js @stripe/stripe-react-native
```
Copy `app/` and `src/` from this folder into the project (replace the generated ones).

`.env`:
```
EXPO_PUBLIC_API_URL=http://<your-computer-LAN-IP>:8000     # Android emulator: http://10.0.2.2:8000
EXPO_PUBLIC_CURRENCY=USD
EXPO_PUBLIC_REVERB_HOST=<your-computer-LAN-IP>
EXPO_PUBLIC_REVERB_PORT=8080
EXPO_PUBLIC_REVERB_SCHEME=http
EXPO_PUBLIC_REVERB_KEY=<REVERB_APP_KEY from the backend .env>
EXPO_PUBLIC_STRIPE_KEY=pk_test_...            # Stripe publishable key (never the secret key)
```

## Run
Maps and push need a **development build**, not Expo Go:
```bash
npx expo run:android      # or: npx expo run:ios
```
Add your Google Maps API key in `app.json` (`android.config.googleMaps.apiKey`, `ios.config.googleMapsApiKey`).
Log in with a demo phone from the backend seeder (`+10000000004`), code `123456`.

## Structure
```
app/                       Expo Router (file-based navigation, built on React Navigation)
  _layout.tsx              providers + auth gate
  (auth)/login.tsx         phone -> OTP
  (tabs)/index.tsx         nearby restaurants + search
  (tabs)/orders.tsx        order history
  (tabs)/profile.tsx
  restaurant/[id].tsx      menu + add to cart
  cart.tsx                 address, tip, payment, quote, place order
  order/[id].tsx           live tracking (map + status timeline)
src/
  lib/api.ts echo.ts push.ts format.ts status.ts
  store/auth.ts cart.ts
  hooks/queries.ts
  components/ItemModal.tsx AddressForm.tsx
  types.ts theme.ts
```

## Notes
- Prices shown here are previews. The server recalculates everything at checkout.
- Card payments use the Stripe PaymentSheet. Add `"@stripe/stripe-react-native"` to `plugins` in app.json and rebuild the dev build.
  The order is only marked paid when Stripe's webhook reaches the backend (use `stripe listen` locally). If the sheet is
  closed, the order screen shows a **Pay now** button; unpaid card orders auto-cancel after 15 minutes.
- Promo codes: entered in the cart; the server validates them and returns the discount in the quote.
  Test card: 4242 4242 4242 4242, any future date, any CVC.
- Push: `getDevicePushTokenAsync` returns an FCM token on Android. For iOS, add
  `@react-native-firebase/messaging` so the backend (FCM) gets an FCM token, not an APNs token.
