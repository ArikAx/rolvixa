# Rolvixa

Rolvixa is a personal job-search tracker. It keeps applications, contacts, CV versions, interviews, and follow-ups in one place so you can see what you applied for, which CV you sent, and what needs attention next.

**[Open the live demo](https://rolvixa.vercel.app/)**

[![Rolvixa landing page with a job application dashboard preview](docs/images/rolvixa-landing.jpg)](https://rolvixa.vercel.app/)

## Features

- **Application tracking** — Record companies, roles, application dates, statuses, job links, contacts, locations, and notes.
- **CV library** — Store multiple CV versions and link the version you sent to each application.
- **Smart Import** — Import CVs and job listings for review before saving them to your tracker.
- **Reminders** — Schedule interviews, follow-ups, and other actions. Choose individual emails, a digest, a digest with separate urgent emails, or no reminder emails.
- **Account management** — Sign in with email and password, verify your address, and reset your password by email.

## Tech stack

| Area | Technology |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| UI | Tailwind CSS, Lucide, Recharts, Leaflet |
| Database | PostgreSQL, Prisma |
| Authentication | Auth.js (NextAuth) |
| Integrations | Resend, Vercel Blob, Gemini |

## Local development

Use Node.js 22.13 or later in the Node 22 release line, npm, and a running PostgreSQL instance. Create an empty local PostgreSQL database named `rolvixa` before applying the migrations.

```bash
git clone https://github.com/ArikAx/rolvixa.git
cd rolvixa
npm ci
```

Create a `.env` file in the repository root. Replace the database credentials and generate an authentication secret with `openssl rand -base64 32`.

```dotenv
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/rolvixa"
AUTH_SECRET="replace-with-a-generated-secret"
NEXTAUTH_URL="http://localhost:3000"
```

Apply the checked-in migrations and generate the Prisma client.

```bash
npx prisma migrate deploy
npx prisma generate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If `RESEND_API_KEY` is unset, the app prints email content, including the account verification link, to the development server terminal.

## Integration settings

| Setting | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Sends verification, password reset, and reminder emails through Resend. |
| `FROM_EMAIL` | Sets the sender address. Use an address on a verified Resend domain for delivery. |
| `BLOB_READ_WRITE_TOKEN` | Gives the app access to its Vercel Blob store for CV uploads. |
| `CRON_SECRET` | Authenticates scheduled requests to the reminder endpoint. Set it before exposing the endpoint. |

## Build and deployment

```bash
npm run build
npm start
```

The build generates the Prisma client. Apply the database migrations to the target database during deployment and set `NEXTAUTH_URL` to the deployed app URL so emailed links point to the right host.

The repository's [Vercel configuration](vercel.json) schedules `GET /api/cron/send-reminders` daily at **08:00 UTC**. On another host, schedule the same request with an `Authorization: Bearer <CRON_SECRET>` header.

## Project layout

| Path | Contents |
| --- | --- |
| [`src/app`](src/app) | Pages, layouts, and API routes |
| [`src/lib`](src/lib) | Shared database, email, and application logic |
| [`src/auth.ts`](src/auth.ts) | Auth.js configuration and credentials sign-in |
| [`prisma`](prisma) | PostgreSQL schema and database migrations |
