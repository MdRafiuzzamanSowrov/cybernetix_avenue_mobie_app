# Cybernetix (mobile) v2

Expo / React Native app with an on-device SQLite database (`cybernetix_v2.db`). Mirrors the web app: Service site + Academy + extras, and an Admin panel that edits every section.

## Install (inside your existing Expo project)
Copy `App.tsx`, `metro.config.js` and the `src/` folder over the project, then:
```sh
rm -rf src && cp -r <unzipped>/src ./src     # replace old src completely
npx expo start -c
```
Open with Expo Go (scan the QR). Press `w` only if you want the browser.

## Admin login
`admin@cybernetix.local` / `admin123` (change it in Me > Change password).

## Admin panel sections
Site content (Home/About/Academy/Contact text), Services, Process steps, Industries, Clients, Partners, Gallery, Pricing plans, Tools, Team, Blog posts, Courses, Instructors, CTF challenges (flag stored hashed), Achievements, Certificates, Consultation requests, Users & roles, Flag submissions.
Each list supports Add / Edit / Delete, and Bulk import (paste a JSON array).

## Reset data
Clear the app's storage in Expo Go (or reinstall). Old v1 data is not reused (new DB file name).
