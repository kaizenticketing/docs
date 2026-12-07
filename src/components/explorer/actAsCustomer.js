// Acting for a customer on the Commerce API, as the box office does: the staff exchange (RFC 8693) of the user's Kaizen
// auth access token, as the actor, and the customer's account id, for a token of that customer on one channel. It
// lasts 15 minutes, with no refresh token, so the explorer exchanges again when it expires. The user needs the
// customers:search permission, and the channel's club must have the Kaizen Wallet.
import { accounts, apis } from "./config.js";

// a customer's account id - its GUID, or as the API gives it (acc_...) - else their customer reference
const accountIdPattern = /^(acc_\w+|[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})$/i;

// the customer an account id or a reference names, on the channel - their account id
export async function resolveCustomer(accessToken, channelId, customer) {
	const text = customer.trim();
	if (accountIdPattern.test(text))
		return text;

	const response = await fetch(apis.commerce.url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${accessToken}`,
			"X-Channel-Id": channelId,
		},
		body: JSON.stringify({
			query: "query ExplorerCustomerByReference($reference: String!) { accounts { customer(filter: { references: [$reference] }, first: 2) { edges { node { id } } } } }",
			variables: { reference: text },
		}),
	});
	const result = await response.json().catch(() => ({}));
	if (!response.ok || result.errors?.length)
		throw new Error(`The Commerce API refused to find the customer: ${result.errors?.[0]?.message ?? response.status}`);

	const ids = (result.data?.accounts?.customer?.edges ?? []).map(x => x.node.id);
	if (ids.length !== 1)
		throw new Error(ids.length === 0 ? `No customer of the channel's club has the reference '${text}'.` : `More than one customer has the reference '${text}' - give the account id.`);

	return ids[0];
}

// the customer's token on the channel, and when it expires
export async function exchangeForCustomer(accessToken, channelId, accountId) {
	const response = await fetch(accounts.tokenUrl, {
		method: "POST",
		body: new URLSearchParams({
			grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
			client_id: accounts.clientId,
			actor_token: accessToken,
			actor_token_type: "urn:ietf:params:oauth:token-type:access_token",
			subject_token: accountId,
			subject_token_type: "urn:kaizen:params:oauth:token-type:account-id",
			scope: `channel:${channelId}`,
		}),
	});
	const tokens = await response.json().catch(() => ({}));
	if (!response.ok)
		throw new Error(`The accounts host refused to let you act for the customer: ${tokens.error_description ?? tokens.error ?? response.status}`);

	return { token: tokens.access_token, expiresAt: Date.now() + tokens.expires_in * 1000 };
}
