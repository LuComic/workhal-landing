import { defineEnvVars } from '@sveltejs/kit/env';

// Keep the site available when delivery isn't configured. The contact action returns 503.
const optionalString = (value: string | undefined) => value?.trim() || undefined;

export const variables = defineEnvVars({
	RESEND_API_KEY: { schema: optionalString },
	CONTACT_TO_EMAIL: { schema: optionalString },
	CONTACT_FROM_EMAIL: { schema: optionalString }
});
