# Workhal landing page

The public-facing landing page for Workhal, built with SvelteKit, Tailwind CSS, and Lucide icons.

## Development

Use Bun with Node.js 22.17 or later in the 22.x series, or Node.js 24+.
Use the same Node.js requirements for production builds.

```sh
bun install
bun run dev
```

## Quality checks

```sh
bun run lint
bun run check
bun test
bun run build
bun audit
```

## Contact form delivery

The contact form uses Resend. Set `RESEND_API_KEY` and `CONTACT_TO_EMAIL` in the
server environment. Set `CONTACT_FROM_EMAIL` to a sender on a verified domain for
production. Without the key or recipient, the site still runs and valid submissions
return a service-unavailable message. Tests mock delivery and need no credentials.

The page content is based on the Workhal product in `../onboarding-site`, including Today, Guides, Calendar, Announcements, Documents, employee access, and manager administration.

# workhal-landing
