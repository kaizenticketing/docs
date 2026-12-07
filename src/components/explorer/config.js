// Where the API explorer signs in and sends its requests - production only

// the example query is the editor's first tab, in place of GraphiQL's own welcome
export const apis = {
	management: { label: "Management", url: "https://api.ktckts.com/management", example: "query Version {\n  version\n}\n" },
	commerce: { label: "Commerce", url: "https://api.ktckts.com/commerce", example: "query Version {\n  metadata {\n    version\n  }\n}\n" },
};

// Kaizen auth, as the box office and kz sign in to it
export const kaizenAuth = {
	issuer: "https://auth.ktckts.com",
	// the explorer's own app at Kaizen auth - a public client, so its id is no secret; empty until the app is made,
	// .. and the page says that sign-in is not set up
	clientId: "",
	// kz's scopes, less offline_access: the explorer keeps no refresh token
	scope: "openid profile email urn:zitadel:iam:user:resourceowner",
};

// acting for a customer: the staff exchange at the accounts host, as the explorer's app there
export const accounts = {
	tokenUrl: "https://accounts.ktckts.com/connect/token",
	clientId: "kaizen-docs",
};
