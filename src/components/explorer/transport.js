// GraphiQL's transport to one API: a JSON POST, with the page's sign-in in the Authorization header. The headers editor
// can add X-Organisation-Id or X-Channel-Id, and overrides the page's own headers.

export function createTransport(url, pageHeaders) {
	return {
		url,
		method: "POST",
		supportedMethods: ["POST"],
		async send({ query, operationName, variables, extensions, headers, signal }) {
			const started = performance.now();
			const body = JSON.stringify({ query, operationName, variables, extensions });
			const response = await fetch(url, {
				method: "POST",
				headers: { "Content-Type": "application/json", ...(await pageHeaders()), ...headers },
				body,
				signal,
			});
			const text = await response.text();

			let result;
			try {
				result = JSON.parse(text);
			} catch {
				result = { errors: [{ message: `${response.status} ${response.statusText}${text ? `: ${text}` : ""}` }] };
			}

			return {
				ok: response.ok && !result.errors?.length,
				method: "POST",
				status: response.status,
				statusText: response.statusText,
				headers: Object.fromEntries(response.headers),
				body: result,
				timing: { totalMs: performance.now() - started },
				size: { request: body.length, response: text.length },
			};
		},
	};
}
