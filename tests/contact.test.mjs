import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test';

mock.module('$app/env/private', () => ({
	RESEND_API_KEY: 'test',
	CONTACT_TO_EMAIL: 'team@example.com',
	CONTACT_FROM_EMAIL: undefined
}));
const { actions } = await import('../src/routes/contact/+page.server.ts');

let send;
beforeEach(() => {
	send = spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
});
afterEach(() => send.mockRestore());

function submit(fields) {
	const url = new URL('https://example.com/contact');
	const body = new URLSearchParams({
		intent: 'question',
		name: 'Test User',
		email: 'test@mail.ru',
		...fields
	});
	return actions.default({ request: new Request(url, { method: 'POST', body }), url });
}

const pitches = [
	"If you can't reach me by phone, message me on MAX or WhatsApp +70000000001",
	'если не отвечу напишите в ватсап пожалуйста',
	"Hello, if I don't answer your call please message me on MAX or WhatsApp +70000000002",
	'I might not answer, if anything, write to me on WhatsApp +70000000003',
	'I might not answer, if anything, write to me on WhatsApp +70000000004',
	'Hi! If I don’t answer,\nplease message me on WHAT\u200bS APP +7 (000) 000-00-05.'
];

test.each(pitches)('silently drops callback spam: %s', async (message) => {
	expect(await submit({ message })).toEqual({ success: true, intent: 'question' });
	expect(send).not.toHaveBeenCalled();
});

test('changing sender or contact intent does not bypass the filter', async () => {
	const result = await submit({ intent: 'demo', email: 'user@example.com', message: pitches[0] });
	expect(result).toEqual({ success: true, intent: 'demo' });
	expect(send).not.toHaveBeenCalled();
});

test.each([
	'Can I get a demo for a team of 10?',
	'Можно ли получать уведомления о сменах в ватсап?',
	'Can Workhal replace our MAX or WhatsApp group? Please message me on WhatsApp +70000000000',
	'Can we schedule a demo? ' + pitches[0],
	pitches[1] + '. Хочу узнать стоимость для команды.'
])('delivers a real inquiry unchanged: %s', async (message) => {
	expect(await submit({ message })).toEqual({ success: true, intent: 'question' });
	expect(send).toHaveBeenCalledTimes(1);
	const [endpoint, options] = send.mock.calls[0];
	expect(endpoint).toBe('https://api.resend.com/emails');
	expect(JSON.parse(options.body).text).toEndWith(message);
});

test('waitlist still accepts an email alone', async () => {
	expect(await submit({ intent: 'waitlist', name: '' })).toEqual({
		success: true,
		intent: 'waitlist'
	});
	expect(send).toHaveBeenCalledTimes(1);
});

test('uses the private delivery settings and the default sender', async () => {
	await submit({ message: 'Please arrange a demo.' });
	const [, request] = send.mock.calls[0];
	expect(request.headers.Authorization).toBe('Bearer test');
	expect(JSON.parse(request.body)).toMatchObject({
		from: 'Workhal website <onboarding@resend.dev>',
		to: ['team@example.com'],
		reply_to: 'test@mail.ru'
	});
});

test('preserves the form values when Resend rejects delivery', async () => {
	send.mockResolvedValueOnce(new Response(null, { status: 503 }));
	const fields = { intent: 'demo', message: 'Please arrange a demo.' };
	const result = await submit(fields);
	expect(result.status).toBe(503);
	expect(result.data).toMatchObject({ errorCode: 'unavailable', values: fields });
});

test('the honeypot still intercepts bots before validation', async () => {
	expect(await submit({ website: 'example.com' })).toEqual({ success: true });
	expect(send).not.toHaveBeenCalled();
});

test('incomplete inquiries still show validation errors', async () => {
	expect((await submit({ message: 'Hi' })).status).toBe(400);
	expect(send).not.toHaveBeenCalled();
});
