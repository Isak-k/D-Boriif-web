# Boriif Tech Content Manager

A separate, modern web administration dashboard for the **Boriif Tech** Android
app. It lets an authorized administrator manage the app's content (posts,
categories and a web-only Play Store link) from a browser — without opening the
Flutter application.

The dashboard talks to the **same** Firebase project (`borif-tech`) and the
**same** Firestore collections the Android app already uses. It is **not** a
conversion of the Flutter project and it does **not** create a second content
database. Changes made here appear in the Android app through its existing
Firestore integration.

> This is an independent project. The Flutter application is not modified.

---

## 1. Technology

- **React 18** + **TypeScript**
- **Vite 5** (dev server + build)
- **Tailwind CSS 3** (dark, branded theme)
- **Firebase Authentication** (email/password)
- **Cloud Firestore** (shared with the Android app)
- **Cloudinary** (unsigned image uploads)

No paid services are used.

---

## 2. Project structure

```
admin_web/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── .env.example            # template (no real secrets)
├── .env.local              # YOUR local values - git-ignored, never commit
└── src/
    ├── main.tsx            # React entry
    ├── App.tsx             # Providers + routes
    ├── index.css           # Tailwind layers + brand component classes
    ├── config/
    │   ├── env.ts          # Typed Vite env access (no secrets)
    │   └── firebase.ts     # Firebase app / auth / Firestore bootstrap
    ├── types/
    │   └── index.ts        # Post / Category / stats / settings types (mirror the app models)
    ├── lib/
    │   ├── cloudinary.ts   # Unsigned upload + trusted-backend deletion
    │   ├── errors.ts       # Friendly Firebase error messages
    │   ├── format.ts       # Date / number formatting
    │   └── validators.ts   # URL + Play Store URL validation
    ├── services/           # Firestore + Auth access (one file per concern)
    │   ├── authService.ts
    │   ├── postService.ts
    │   ├── categoryService.ts
    │   ├── statsService.ts
    │   └── settingsService.ts
    ├── context/
    │   ├── AuthContext.tsx # Authoritative admin status
    │   └── ToastContext.tsx
    ├── routes/
    │   └── ProtectedRoute.tsx
    ├── components/
    │   ├── ui/             # Reusable primitives (Button, Input, Modal, ...)
    │   ├── layout/         # Sidebar, Topbar, DashboardLayout
    │   └── posts/          # PostForm, PostTable, ImageUploader
    └── pages/
        ├── LoginPage.tsx
        ├── DashboardPage.tsx
        ├── PostsPage.tsx
        ├── PostEditorPage.tsx
        ├── CategoriesPage.tsx
        ├── SettingsPage.tsx
        └── NotFoundPage.tsx
```

---

## 3. Installation

Requires **Node.js 18+** (built and checked with Node 24 / npm 11).

```bash
cd "D:\Boriif Tech\admin_web"
npm install
```

If your global npm cache is not writable in your environment, use a project
local cache:

```bash
npm install --cache ".\.npm-cache" --no-audit --no-fund
```

---

## 4. Environment variables

Copy the template and fill in the values:

```bash
copy .env.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase **web** API key (public by design) |
| `VITE_FIREBASE_AUTH_DOMAIN` | `borif-tech.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `borif-tech` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `borif-tech.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender id |
| `VITE_FIREBASE_APP_ID` | Web app id |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | **Unsigned** upload preset |
| `VITE_CLOUDINARY_FOLDER` | Upload folder (default `app-discovery`) |
| `VITE_NOTIFY_WORKER_URL` | Trusted backend URL (Worker) — optional, see §7 |
| `VITE_SUPER_ADMIN_EMAIL` | UI hint only; authorization is re-verified against Firebase |

`.env.local` is git-ignored. **Never commit real values.** The Firebase web
config and the Cloudinary *unsigned* preset are not secrets, but do not put a
Cloudinary `api_secret`, a service-account JSON, or any password in any env
file.

---

## 5. Firebase configuration

- Project: **`borif-tech`** (the same project the Android app uses).
- Authentication: enable **Email/Password** in the Firebase console
  (Authentication → Sign-in method).
- Firestore: same database as the app. No new collections are created for
  content; the dashboard reads/writes `posts` and `categories` exactly as the
  app does.

### Collections and documents used

| Path | Read | Write | Notes |
| --- | --- | --- | --- |
| `posts/{postId}` | Admin (published visible to all) | Admin | Same schema as `Post.toFirestore()` |
| `categories/{categoryId}` | Public | Admin | `{ name, createdAt, updatedAt }` |
| `admins/{uid}` | Owner / admin | Super-admin only | Authorization source |
| `settings/app` | Signed-in | **Admin (rule required, see §8)** | Web-only Play Store link |

`posts` field names/types preserved exactly: `code`, `title`,
`shortDescription`, `description`, `imageUrl`, `imagePath`, `postType`,
`categoryId`, `playStoreUrl`, `externalUrl`, `isPublished`, `createdAt`,
`updatedAt`, `publishedAt`, `viewsCount`, `likesCount`.

`playStoreUrl` (“Get Now”) and `externalUrl` (“Visit website”) are stored as
**independent** fields and are never written into each other.

---

## 6. Cloudinary configuration

- Uses the **unsigned** upload preset (`VITE_CLOUDINARY_UPLOAD_PRESET`) and the
  cloud name only. **No API key or secret is used in the browser.**
- Upload endpoint: `https://api.cloudinary.com/v1_1/<cloud>/image/upload`.
- Optional `folder` parameter matches the Android app's default (`app-discovery`).

Image management supports upload, preview-before-save, replace and remove.

---

## 7. Secure image deletion (trusted backend)

Deleting a Cloudinary asset requires **signed** credentials, which must never be
exposed to the browser. The dashboard therefore delegates deletion to the same
**trusted Cloudflare Worker** the Android app uses
(`notification-worker/`, action `deleteImage`), which:

1. verifies the caller's Firebase **ID token**,
2. re-checks administrator authorization,
3. signs the Cloudinary `destroy` with server-side secrets,
4. clears the post's image fields after the asset is removed.

The integration is wired and ready, but **deletion cannot work until the Worker
is deployed and `VITE_NOTIFY_WORKER_URL` is set.** Until then the Remove button
only clears the image reference fields on the post (the Cloudinary asset is
left untouched) and the UI reports that secure deletion is unavailable.

---

## 8. Firestore security — required change for App Settings

The project's current `firestore.rules` do **not** define a `settings`
collection, so reads/writes to `settings/app` are **denied**. The dashboard
never weakens or deploys rules on its own.

To enable **App Settings → Play Store link management**, the following
administrator-only rule is required (for **your approval**, not deployed by this
project):

```
match /settings/{docId} {
  allow read: if isSignedIn();
  allow write: if isAdmin();
}
```

Until this rule is approved and deployed, saving the Play Store link shows a
clear message and the required rule. Everything else (posts, categories,
statistics, authentication) works with the existing rules unchanged.

---

## 9. Administrator authorization

Access is granted **only** to existing authorized administrators and is always
verified against Firebase — never from browser state, local storage or a
frontend variable:

- **Verified super-admin**: email `hisakkedi@gmail.com` **and**
  `email_verified == true`.
- **Admin document**: a live `admins/{uid}` document with `isAdmin == true` and
  `uid == <auth.uid>`.

This mirrors the app's `isAdmin()` rules exactly, and every write is still
enforced server-side by Firestore rules. There is **no public administrator
registration page**.

---

## 10. Development commands

```bash
npm run dev        # start the dev server (http://localhost:5173)
npm run typecheck  # TypeScript type check (tsc --noEmit)
npm run build      # type check + production build -> dist/
npm run preview    # preview the production build locally
```

---

## 11. Production build

```bash
npm run build
```

Output goes to `dist/`. It is a static SPA. When hosting, configure a
**single-page-app fallback** (rewrite all unknown paths to `index.html`) so
client-side routes like `/posts/…/edit` resolve correctly. Add your hosting
domain to **Authentication → Settings → Authorized domains** in Firebase.

---

## 12. Deployment requirements

1. `npm run build` produces `dist/`.
2. Host `dist/` on any static host with SPA fallback (Firebase Hosting, Netlify,
   Vercel, Cloudflare Pages, …).
3. Add the production domain to Firebase **Authorized domains**.
4. Set the same `VITE_*` variables at build time in the hosting environment.
5. (Optional) Deploy the trusted Worker and set `VITE_NOTIFY_WORKER_URL` to
   enable secure image deletion.
6. (After your approval) add the `settings` rule from §8.

---

## 13. Security summary

- No Cloudinary secrets, service-account credentials or passwords are present in
  the frontend or the repository.
- Authorization is authoritative (Firebase), and Firestore rules remain the
  final gate for every write.
- No Firebase rules are deployed and no Cloudflare Worker is deployed by this
  project.
- No paid services are introduced.
