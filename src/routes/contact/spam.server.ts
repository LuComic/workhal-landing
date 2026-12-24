// Match the entire callback pitch so a real inquiry can include contact instructions.
const callbackOpenings = [
	/^if you (?:cant|cannot) reach me (?:by phone )?/,
	/^if i (?:dont|do not) (?:answer|pick up) (?:(?:your call|the call|the phone) )?/,
	/^i (?:might|may) not answer (?:if anything )?/,
	/^если (?:я )?не отвечу /
];

const messagingRequests = [
	/^(?:please )?(?:message|text|contact|write to) me (?:on|via) (?:max or )?whats ?app(?: please)?$/,
	/^(?:пожалуйста )?напишите (?:мне )?в (?:ватсапп?|вацап|whats ?app)(?: пожалуйста)?$/
];

export function isCallbackSpam(message: string) {
	const text = message
		.normalize('NFKC')
		.toLowerCase()
		.replace(/\p{Cf}|['’]/gu, '')
		// Phone numbers and punctuation vary between submissions.
		.replace(/[^\p{L}]+/gu, ' ')
		.trim()
		.replace(/^(?:hello|hi|здравствуйте) /, '');

	for (const opening of callbackOpenings) {
		const match = text.match(opening);
		if (match) {
			const request = text.slice(match[0].length);
			return messagingRequests.some((pattern) => pattern.test(request));
		}
	}

	return false;
}
