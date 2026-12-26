# Duebook

Duebook is a website where a university student tracks subjects, assignments, exams and marks. It opens on what is overdue, what is due next, and how each subject is going.

There is no account and no server. Your data stays in your browser.

## Features

- **Dashboard:** overdue work first, then the next 7 days, then each subject's current mark, progress and target.
- **Subjects:** create, edit, archive and delete. Each subject shows the average you need on the remaining work to reach your target.
- **Assessments:** search, sort, and filter by subject, status and type. Change a status directly from the list.
- **Calendar:** a month grid, or a dated list on small screens.
- **Settings:** light, dark or system theme, editable grade bands, JSON export and import, sample data, and clearing all data.

## Setup

You need Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

Open the address that Vite prints. Choose **Look around with sample data** to see every page filled in.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site locally |
| `npm run lint` | Runs ESLint; warnings fail |
| `npm run typecheck` | Checks types in strict mode |
| `npm test` | Runs the tests once |
| `npm run test:watch` | Runs the tests on every change |
| `npm run check` | Runs lint, type check, tests and build |

## Deployment

`.github/workflows/deploy.yml` checks, builds and publishes the site to GitHub Pages on every push to `main`.

1. Push the repository to GitHub.
2. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. If the first deployment ran before step 2, open **Actions > Deploy to GitHub Pages** and choose **Run workflow**.

The site works under any repository path without configuration. Asset addresses are relative, and pages use hash addresses such as `#/calendar`, so refreshing never returns a 404. Any static host can serve `dist/`.

## Where data is stored

Everything is kept in `localStorage` under the key `duebook:data`, in one browser on one device. Nothing is sent anywhere: fonts and all other assets are served with the site.

- Clearing the browser's site data deletes it, and so can some private browsing modes. Export a backup from Settings now and then.
- To move to another device, export on the old one and import on the new one.
- On `username.github.io`, every Pages site of that user shares one storage area. Only publish other sites there that you trust.
- An imported file is checked in full before anything is replaced. If it has a problem, nothing changes and the problems are listed.
- If stored data ever becomes unreadable, Duebook leaves it alone and offers to export the raw contents before resetting.

Stored data carries a version number. To change its shape, raise `DATA_VERSION` in `src/lib/model.ts` and add the upgrade step to `MIGRATIONS` in `src/lib/validate.ts`. Older data and exports are then upgraded when they are read.

## How marks are worked out

- **Current mark** = sum of (mark received ÷ marks available × weight) ÷ sum of graded weights. It covers graded work only.
- **Average needed** = (target − weighted points earned) ÷ (100 − graded weight) × 100. Above 100 the target is out of reach; at 0 or below it is secured. When no weight remains, the final result is shown.
- **Overdue** means past the due time and neither submitted nor graded.

## Decisions

- **Rounding:** marks show one decimal place, and the grade is taken from the mark as shown. The average needed is rounded up, so reaching it always reaches the target.
- **Weights not totalling 100%:** you get a warning but can still save. The average needed always measures against 100%, so weight not yet entered counts as remaining. If graded weight passes 100%, the final result is the current mark.
- **Weight completed** counts submitted and graded work. Work awaiting a mark is striped in the weight strip.
- **Grading:** a graded assessment always has a mark, and no other status does. Entering a mark sets the status to Graded.
- **Next 7 days** runs from now to the end of the seventh day after today.
- **Due times** are stored as plain local clock times without a time zone. 5 pm stays 5 pm if you travel. New assessments start at 23:59, and times are shown on a 24-hour clock.
- **Archived subjects** are left out of the dashboard and calendar. On the Assessments page, choose "All, including archived".
- **Two tabs** stay in step, so neither overwrites the other's saved changes.

## Code

```
src/
  app/        shell, routes, editor dialogs, recovery screen
  features/   one folder per area: dashboard, subjects, assessments, calendar, settings
  lib/        marks, dates, deadlines, validation, storage (no React or browser globals in calculations)
  styles/     design tokens
  ui/         shared controls
```

Design tokens are in `src/styles/index.css`. Red is reserved for overdue work and yellow for today, so no subject colour uses either.

### Dependencies

Beyond the core stack of React, Vite, Tailwind CSS, TypeScript and Vitest:

| Package | Reason |
| --- | --- |
| `@fontsource-variable/archivo` | Hosts the typeface with the site, so no request goes to a font service |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `globals` | Linting, including the rules of hooks |
| `@vitejs/plugin-react`, `@tailwindcss/vite`, `@types/*` | Connect the core stack and provide types |

Routing, icons, dialogs and validation are small enough to live in the repository. TypeScript stays on 6.0 until `typescript-eslint` supports 7.

## Future ideas

- Reminders before a due date
- Calendar file (.ics) export
- Repeating assessments, such as weekly quizzes
- Overall average weighted by credit points
- "What if" marks for work not yet graded
- Offline use as an installable app

## Licence

[MIT](LICENSE). The Archivo typeface is under the SIL Open Font License.
