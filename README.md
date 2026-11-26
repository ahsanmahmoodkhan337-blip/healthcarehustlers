# Healthcare Hustlers LMS

Learning portal for healthcarehustlers.org: offline (recorded) courses, live batches, private Q&A, homework, payment approvals, Google Drive video folders and a 1-computer + 1-phone device lock.

Built with Next.js, Supabase (database, logins, file storage) and the Google Drive API. Runs free on Vercel + Supabase to start.

---

## Setup (about 45 minutes, no coding)

You'll create 4 free accounts and copy a few keys between them. Keep a notes file open to paste keys into.

### 1. Supabase (database and logins)
1. Go to **supabase.com** → Start your project → sign in with Google.
2. **New project** → name `hh-lms`, set a database password (save it), region **Singapore** or **Mumbai** → Create.
3. Left menu **SQL Editor** → **New query** → paste everything from `supabase/schema.sql` → **Run**. You should see "Success".
4. Left menu **Project Settings → API**. Copy into your notes:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key (click Reveal) → `SUPABASE_SERVICE_ROLE_KEY` — keep this secret.
5. Left menu **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up" (the LMS creates accounts itself) and turn **off** "Confirm email". Save.

### 2. Google Drive access (service account)
1. Go to **console.cloud.google.com** with the Google account that owns your lecture folders.
2. Top bar → project picker → **New project** → `hh-lms` → Create, and select it.
3. Search bar → **Google Drive API** → **Enable**.
4. Menu → **IAM & Admin → Service accounts** → **Create service account** → name `lms-drive` → Done.
5. Click the new account → **Keys** tab → **Add key → Create new key → JSON** → a file downloads.
6. Open that file in Notepad, copy **all** of it and paste it on **one line** as `GOOGLE_SERVICE_ACCOUNT_JSON`.
7. Copy the service account's email (looks like `lms-drive@hh-lms.iam.gserviceaccount.com`).
8. In Google Drive, **share every lecture folder** (each course's recorded folder and each live batch folder) with that email as **Editor**. Untick "Notify people".

### 3. Email sending (Gmail App Password)
1. Sign in to the Google account you'll send from (e.g. info@healthcarehustlers.org).
2. **myaccount.google.com → Security** → turn on **2-Step Verification** if it's off.
3. Search "App passwords" in your Google Account → create one named `LMS` → copy the 16 letters → `SMTP_PASS`.
4. Set `SMTP_USER` and `MAIL_FROM` to that email.

### 4. GitHub (stores the code)
1. Go to **github.com** → sign up.
2. **+** (top right) → **New repository** → name `hh-lms` → **Private** → Create.
3. Click **uploading an existing file** → drag in **all files and folders** from this package (not the zip itself) → **Commit changes**.

### 5. Vercel (runs the website)
1. Go to **vercel.com** → **Sign up with GitHub**.
2. **Add New → Project** → import `hh-lms`.
3. Open **Environment Variables** and add every line from `.env.example` with your real values:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SITE_URL` (`https://lms.healthcarehustlers.org`), `GOOGLE_SERVICE_ACCOUNT_JSON`, `SMTP_HOST` (`smtp.gmail.com`), `SMTP_PORT` (`465`), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL`, `CRON_SECRET` (any long random text).
4. **Deploy**. After 1–2 minutes you get a link like `hh-lms.vercel.app`.

### 6. Your domain
1. Vercel project → **Settings → Domains** → add `lms.healthcarehustlers.org`.
2. Vercel shows a **CNAME** record. Add it where your domain's DNS is managed (your hosting / domain panel): Type `CNAME`, Name `lms`, Value `cname.vercel-dns.com`.
3. Wait up to an hour; Vercel shows "Valid Configuration".

### 7. First use
1. Open `https://lms.healthcarehustlers.org/setup` → create your admin account (this page only works once).
2. Sign in → **Courses & folders**: paste each course's Drive folder link → Save.
3. **Live batches**: create batches, pick the tutor, paste each batch's recordings folder link.
4. **Tutors & admins**: add your tutors.
5. Test: enrol yourself from the home page with a second email, approve it in **Payments**, sign in.

---

## How daily work goes

- **New payment** → you get an email → **Payments** → View screenshot → **Approve**. The student gets a welcome email and can sign in with the email and password they chose.
- **Drive requests** → students press "Request access" on the folder. Approve them in **Drive requests** (the LMS shows who is really enrolled) or in Google Drive.
- **Adding videos** → upload into the course/batch folder, named with a number first: `01 - Introduction.mp4`. Lessons appear automatically within minutes (or press "Check for new videos").
- **Live students** (enrolled on healthcarehustlers.org) → **Add live students** → paste name, email, phone → they get a "set your password" email.
- **Changed phone/laptop** → **Students** → **Reset devices**.
- **Remove someone** → **Students** → **Revoke** (blocks login and removes them from the Drive folders).

## Automatic live enrolment from the main website (optional)

Your main site can call:
```
POST https://lms.healthcarehustlers.org/api/live-enrol
Header: x-api-key: <CRON_SECRET>
Body (JSON): { "name": "...", "email": "...", "phone": "...", "course_slug": "medical-coding" }
```
Course slugs: `medical-billing`, `medical-coding`, `medical-scribing`, `prior-authorization`, `accounts-receivable`, `dental-billing`. The student is added to that course's newest active batch.

## Good to know
- Students must open Drive with the **same Gmail** they enrolled with.
- Drive videos play inside the LMS with a moving watermark of the student's email and phone. On some iPhones the embedded player can't load restricted Drive files; those students get an "Open in Google Drive" link.
- No website can fully block screen recording. Watermarks make leaks traceable.
- Change the US$ rate in `lib/constants.ts` (`PKR_PER_USD`).
