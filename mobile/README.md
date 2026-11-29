# Cone Android app

React Native (Expo) app for the Cone marketplace. It talks to the same backend as the website
(`openapi.yaml` in the backend repo). Customer features only: browse, search, ad details, phone
sign-in, post an ad with photos, saved ads, my ads. Staff tools stay on the website.

## Get a test APK (no Android Studio needed)
1. On GitHub open this repo > **Actions** > **Build Android APK** > **Run workflow**.
2. Wait about 10-15 minutes. Open the finished run and download **cone-android-apk** (a zip).
3. Unzip it, copy the `.apk` to your phone, open it and allow "install unknown apps".

## Point the app at a server
Edit `extra.apiUrl` in `app.json` (must end in `/api/v1`), or add a GitHub repository variable
named `API_URL` (Settings > Secrets and variables > Actions > Variables). Then run the workflow again.
The Account tab shows which server the app is using.

## Run on your computer (optional)
`npm install`, then `npx expo start`, and open it with the Expo Go app.
