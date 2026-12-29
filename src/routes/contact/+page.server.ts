import * as env from '$app/env/private';
import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';
import { isCallbackSpam } from './spam.server';

const allowedIntents = new Set(['question', 'demo', 'setup']);

function readField(data: FormData, key: string, maxLength: number) {
	return String(data.get(key) ?? '')
		.trim()
		.slice(0, maxLength);
}

function escapeHtml(value: string) {
	return value.replace(
		/[&<>'"]/g,
		(character) =>
			({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' })[character] ??
			character
	);
}

export const actions = {
	default: async ({ request, url }) => {
		const data = await request.formData();
		const website = readField(data, 'website', 200);

		if (website) {
			return { success: true };
		}

		const rawIntent = readField(data, 'intent', 20);
		const values = {
			intent: allowedIntents.has(rawIntent) ? rawIntent : 'question',
			name: readField(data, 'name', 100),
			email: readField(data, 'email', 254),
			organization: readField(data, 'organization', 120),
			message: readField(data, 'message', 3000)
		};
		const errors = {
			name: values.name.length < 2,
			email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email),
			message: values.message.length < 10
		};

		if (errors.name || errors.email || errors.message) {
			return fail(400, { values, errors, errorCode: 'validation' as const });
		}

		if (isCallbackSpam(values.message)) {
			return { success: true, intent: values.intent };
		}

		const resendApiKey = env.RESEND_API_KEY?.trim();
		const contactToEmail = env.CONTACT_TO_EMAIL?.trim();
		const contactFromEmail = env.CONTACT_FROM_EMAIL?.trim();

		if (!resendApiKey || !contactToEmail) {
			return fail(503, { values, errorCode: 'unavailable' as const });
		}

		const intentLabels: Record<string, string> = {
			question: 'Question',
			demo: 'Workhal demo',
			setup: 'On-site setup help'
		};
		const subject = `[Workhal contact] ${intentLabels[values.intent]} from ${values.name}`;
		const emailText = [
			`Reason: ${intentLabels[values.intent]}`,
			`Name: ${values.name}`,
			`Email: ${values.email}`,
			`Workplace: ${values.organization || 'Not provided'}`,
			`Page: ${url.href}`,
			'',
			values.message
		];
		const emailHtml = `<h2>New Workhal message</h2>
					<p><strong>Reason:</strong> ${escapeHtml(intentLabels[values.intent])}</p>
					<p><strong>Name:</strong> ${escapeHtml(values.name)}</p>
					<p><strong>Email:</strong> ${escapeHtml(values.email)}</p>
					<p><strong>Workplace:</strong> ${escapeHtml(values.organization || 'Not provided')}</p>
					<hr>
					<p>${escapeHtml(values.message).replace(/\n/g, '<br>')}</p>`;
		let response: Response;
		try {
			response = await fetch('https://api.resend.com/emails', {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${resendApiKey}`,
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					from: contactFromEmail || 'Workhal website <onboarding@resend.dev>',
					to: [contactToEmail],
					reply_to: values.email,
					subject,
					text: emailText.join('\n'),
					html: emailHtml
				})
			});
		} catch {
			return fail(503, { values, errorCode: 'unavailable' as const });
		}

		if (!response.ok) {
			return fail(503, { values, errorCode: 'unavailable' as const });
		}

		return { success: true, intent: values.intent };
	}
} satisfies Actions;
