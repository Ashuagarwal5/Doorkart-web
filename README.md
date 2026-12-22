This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Tests

- `npm test`: unit tests (`tests/`).
- `npm run test:e2e`: browser tests with Playwright (`e2e/`), on a desktop and a phone screen. They only read: no sign-in, orders or reviews. They need the backend API running and a production build:

  ```bash
  npm run build
  npm run test:e2e
  ```

  They start `next start` on port 3002 (`E2E_PORT` changes it). To test a server that is already running, set `E2E_BASE_URL`, for example `E2E_BASE_URL=http://localhost:3001`. The first time, install the browser with `npx playwright install chromium`. A failed run leaves screenshots and a trace in `test-results/`, and `npx playwright show-report` opens the report.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
