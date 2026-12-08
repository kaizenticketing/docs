// The signed-in user as the Management API knows them: their name, their own organisation, and the organisations they
// may act as - the list the box office's sidebar shows. Production has these fields, so they work before a release.
import { apis } from "./config.js";

export async function readCurrentUser(accessToken) {
	const response = await fetch(apis.management.url, {
		method: "POST",
		headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
		body: JSON.stringify({
			query: "query ExplorerCurrentUser { users { currentUser { fullName currentOrganisation { id } accessibleOrganisations { id name } } } }",
		}),
	});
	const result = await response.json().catch(() => ({}));
	const user = result.data?.users?.currentUser;
	if (!response.ok || result.errors?.length || !user)
		throw new Error(`The Management API refused to read your user: ${result.errors?.[0]?.message ?? response.status}`);

	return {
		name: user.fullName,
		organisationId: user.currentOrganisation.id,
		organisations: [...user.accessibleOrganisations].sort((a, b) => a.name.localeCompare(b.name)),
	};
}
