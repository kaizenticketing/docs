// GraphiQL fixes its editors' font at 15px and takes no option for it, so the explorer gives each editor a smaller one
// as Monaco makes it - the query, variables, headers and response editors alike. Monaco gives the page its API only
// through the global that MonacoEnvironment.globalAPI turns on, and GraphiQL loads Monaco after the page starts, so a
// setter on that global sees the API arrive. Import this after graphiql/setup-workers, which makes MonacoEnvironment.
const fontSize = 12;

let monaco;
globalThis.MonacoEnvironment.globalAPI = true;
Object.defineProperty(globalThis, "monaco", {
	configurable: true,
	get: () => monaco,
	set: api => {
		monaco = api;
		// the setter runs while Monaco still loads, so it only wraps create: a call into Monaco's services this early
		// starts them before the rest of Monaco has registered its own, and the editors then fail to start them
		const create = api.editor.create;
		api.editor.create = (element, options, override) => create(element, { ...options, fontSize }, override);
	},
});
