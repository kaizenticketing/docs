// Sign-in with Kaizen auth: the authorization code flow with PKCE (RFC 7636), with no library - the Web Crypto API and
// a few fetch calls. The access token lives in the tab's sessionStorage, with no refresh token: when it expires, the
// user signs in again.
import { kaizenAuth } from "./config.js";

const sessionKey = "kaizen-explorer:session";
const pendingKey = "kaizen-explorer:sign-in";

export const isSignInSetUp = () => kaizenAuth.clientId !== "";

// the session in this tab, while its access token lasts
export function currentSession() {
	const session = read(sessionKey);
	if (session && session.expiresAt > Date.now())
		return session;

	sessionStorage.removeItem(sessionKey);
	return null;
}

// sends the browser to Kaizen auth's sign-in page; it comes back to this page with a code
export async function signIn(api) {
	const discovery = await discover();
	const verifier = randomText();
	const state = randomText();
	sessionStorage.setItem(pendingKey, JSON.stringify({ verifier, state, api }));

	const url = new URL(discovery.authorization_endpoint);
	url.search = new URLSearchParams({
		client_id: kaizenAuth.clientId,
		redirect_uri: redirectUri(),
		response_type: "code",
		scope: kaizenAuth.scope,
		code_challenge: await challengeOf(verifier),
		code_challenge_method: "S256",
		state,
	}).toString();
	location.assign(url);
}

// on the way back from Kaizen auth: swaps the code for the tokens, and takes the code out of the address. Returns the
// API the user signed in from, or null when the page did not come back from a sign-in
export async function completeSignIn() {
	const params = new URLSearchParams(location.search);
	if (!params.has("code") && !params.has("error"))
		return null;

	const pending = read(pendingKey);
	sessionStorage.removeItem(pendingKey);
	history.replaceState(null, "", location.pathname);

	if (params.has("error"))
		throw new Error(`Kaizen auth refused the sign-in: ${params.get("error_description") ?? params.get("error")}`);
	if (!pending || pending.state !== params.get("state"))
		throw new Error("The sign-in did not start in this tab - sign in again.");

	const discovery = await discover();
	const response = await fetch(discovery.token_endpoint, {
		method: "POST",
		body: new URLSearchParams({
			grant_type: "authorization_code",
			code: params.get("code"),
			redirect_uri: redirectUri(),
			client_id: kaizenAuth.clientId,
			code_verifier: pending.verifier,
		}),
	});
	const tokens = await response.json();
	if (!response.ok)
		throw new Error(`Kaizen auth refused the sign-in: ${tokens.error_description ?? tokens.error ?? response.status}`);

	const claims = claimsOf(tokens.id_token);
	sessionStorage.setItem(sessionKey, JSON.stringify({
		accessToken: tokens.access_token,
		expiresAt: Date.now() + tokens.expires_in * 1000,
		idToken: tokens.id_token,
		name: claims.name ?? claims.email ?? claims.preferred_username ?? "",
	}));
	return pending.api;
}

// ends the sign-in here and at Kaizen auth, which comes back to this page
export async function signOut() {
	const session = read(sessionKey);
	sessionStorage.removeItem(sessionKey);

	const discovery = await discover();
	if (!session?.idToken || !discovery.end_session_endpoint) {
		location.reload();
		return;
	}

	const url = new URL(discovery.end_session_endpoint);
	url.search = new URLSearchParams({
		id_token_hint: session.idToken,
		post_logout_redirect_uri: redirectUri(),
		client_id: kaizenAuth.clientId,
	}).toString();
	location.assign(url);
}

// #region Internal Implementation

const redirectUri = () => `${location.origin}/explorer/`;

let discovery;
async function discover() {
	discovery ??= fetch(`${kaizenAuth.issuer}/.well-known/openid-configuration`).then(x => {
		if (!x.ok)
			throw new Error(`Kaizen auth is not reachable (${x.status})`);

		return x.json();
	});
	return discovery;
}

function read(key) {
	try {
		return JSON.parse(sessionStorage.getItem(key) ?? "null");
	} catch {
		return null;
	}
}

function randomText() {
	return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function challengeOf(verifier) {
	return base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}

function base64Url(bytes) {
	return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// who signed in, from the ID token Kaizen auth just sent over TLS - for the page to show, never to trust
function claimsOf(idToken) {
	try {
		const payload = atob(idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"));
		return JSON.parse(new TextDecoder().decode(Uint8Array.from(payload, x => x.charCodeAt(0))));
	} catch {
		return {};
	}
}

// #endregion
