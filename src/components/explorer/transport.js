// GraphiQL's transport to one API: a JSON POST, with the page's sign-in and chosen organisation in its headers. The
// headers editor can add X-Channel-Id, and overrides the page's own headers. A request with no Authorization header is
// not sent: GraphiQL shows signedOut in its place.

export function createTransport(url, pageHeaders, signedOut) {
	return {
		url,
		method: "POST",
		supportedMethods: ["POST"],
		async send({ query, operationName, variables, extensions, headers, signal }) {
			const started = performance.now();
			const body = JSON.stringify({ query, operationName, variables, extensions });
			const sent = { "Content-Type": "application/json", ...(await pageHeaders()), ...headers };
			if (!Object.keys(sent).some(x => x.toLowerCase() === "authorization")) {
				return {
					ok: false,
					method: "POST",
					status: 401,
					statusText: "Unauthorized",
					headers: {},
					body: { errors: [{ message: signedOut }] },
					timing: { totalMs: 0 },
					size: { request: body.length, response: 0 },
				};
			}

			const response = await fetch(url, {
				method: "POST",
				headers: sent,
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
