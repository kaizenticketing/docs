// The API Explorer: GraphiQL against the Management or the Commerce API in production. Before sign-in it shows the
// public reference's schema (schema/<api>.json, loaded only on this page), and runs nothing; after sign-in with Kaizen
// auth, GraphiQL reads the live schema from the API, with what only Kaizen users can reach. Sign-in is for beta members,
// so its button shows only on the link we send them (/explorer/?sign-in). A user who may act as more than one
// organisation picks one for both APIs, and on the Commerce API a box office user can act for a customer.
import "graphiql/setup-workers/vite";
import "./editorFont.js";
import "graphiql/style.css";
import { GraphiQL } from "graphiql";
import { useEffect, useMemo, useRef, useState } from "react";
import { exchangeForCustomer, resolveCustomer } from "./actAsCustomer.js";
import { apis } from "./config.js";
import { readCurrentUser } from "./currentUser.js";
import { completeSignIn, currentSession, signIn, signOut } from "./kaizenAuth.js";
import { createTransport } from "./transport.js";

const apiKey = "kaizen-explorer:api";
const organisationKey = "kaizen-explorer:organisation";
const publicCopies = import.meta.glob("../../../schema/*.json", { import: "default" });
const signedOutRun = "Running queries against production is for beta members - read Join the beta at https://docs.ktckts.com/api/join-the-beta/";

export default function Explorer() {
	// read before a sign-in's return replaces the address
	const [offerSignIn] = useState(() => new URLSearchParams(location.search).has("sign-in"));
	const [api, setApi] = useState(() => (sessionStorage.getItem(apiKey) in apis ? sessionStorage.getItem(apiKey) : "management"));
	const [session, setSession] = useState(currentSession);
	const [user, setUser] = useState(null);
	// another organisation the user chose to act as - null for their own
	const [organisationId, setOrganisationId] = useState(() => sessionStorage.getItem(organisationKey));
	const [publicSchema, setPublicSchema] = useState();
	const [acting, setActing] = useState(null);
	const [message, setMessage] = useState(null);
	const theme = useStarlightTheme();

	// a request reads the latest sign-in, so a staff token is exchanged again when it expires
	const actingRef = useRef(acting);
	actingRef.current = acting;
	const organisationRef = useRef(organisationId);
	organisationRef.current = organisationId;

	useEffect(() => {
		completeSignIn()
			.then(signedInFrom => {
				if (signedInFrom)
					chooseApi(signedInFrom);
				setSession(currentSession());
			})
			.catch(x => setMessage(x.message));
	}, []);

	// the tab keeps the chosen organisation until the sign-in ends
	useEffect(() => {
		if (!session) {
			setUser(null);
			chooseOrganisation(null);
			return;
		}

		readCurrentUser(session.accessToken)
			.then(setUser)
			.catch(x => setMessage(x.message));
	}, [session?.accessToken]);

	useEffect(() => {
		if (session)
			return;

		setPublicSchema(undefined);
		const load = publicCopies[`../../../schema/${api}.json`];
		(load ? load().then(x => ({ __schema: x.__schema })) : Promise.resolve(null)).then(setPublicSchema);
	}, [api, session]);

	const transport = useMemo(
		() =>
			createTransport(apis[api].url, async () => {
				const current = currentSession();
				if (!current) {
					if (session) {
						setSession(null);
						setActing(null);
						setMessage("Your sign-in has expired - sign in again.");
					}
					return {};
				}

				const customer = api === "commerce" ? actingRef.current : null;
				if (!customer) {
					return {
						Authorization: `Bearer ${current.accessToken}`,
						...(organisationRef.current && { "X-Organisation-Id": organisationRef.current }),
					};
				}

				// renew the staff token a little before it expires
				if (customer.expiresAt - 30_000 < Date.now())
					Object.assign(customer, await exchangeForCustomer(current.accessToken, customer.channelId, customer.accountId));

				return { Authorization: `Bearer ${customer.token}`, "X-Channel-Id": customer.channelId };
			}, signedOutRun),
		[api, session],
	);

	// each API keeps its own tabs and history
	const storage = useMemo(() => namespacedStorage(`kaizen-explorer:${api}:`), [api]);

	function chooseApi(next) {
		sessionStorage.setItem(apiKey, next);
		setApi(next);
		setMessage(null);
	}

	function chooseOrganisation(next) {
		if (next)
			sessionStorage.setItem(organisationKey, next);
		else
			sessionStorage.removeItem(organisationKey);
		setOrganisationId(next);
	}

	function start(action) {
		setMessage(null);
		action().catch(x => setMessage(x.message));
	}

	const ready = session || publicSchema !== undefined;
	const name = user?.name || session?.name;

	return (
		<div className="kz-explorer not-content">
			<div className="kz-explorer-bar">
				<div className="kz-explorer-apis" role="group" aria-label="API">
					{Object.entries(apis).map(([key, x]) => (
						<button key={key} type="button" aria-pressed={api === key} onClick={() => chooseApi(key)}>
							{x.label}
						</button>
					))}
				</div>
				<div className="kz-explorer-sign-in">
					{session ? (
						<>
							<span>Signed in{name ? ` as ${name}` : ""}</span>
							{user?.organisations.length > 1 && (
								<label className="kz-explorer-organisation">
									<span>Organisation</span>
									<select
										value={organisationId ?? user.organisationId}
										onChange={e => chooseOrganisation(e.target.value === user.organisationId ? null : e.target.value)}
									>
										{user.organisations.map(x => (
											<option key={x.id} value={x.id}>{x.name}</option>
										))}
									</select>
								</label>
							)}
							<button type="button" onClick={() => start(signOut)}>Sign out</button>
						</>
					) : (
						offerSignIn && <button type="button" onClick={() => start(() => signIn(api))}>Sign in with Kaizen auth</button>
					)}
				</div>
			</div>

			{api === "commerce" && session && (
				<ActAsCustomer
					acting={acting}
					onAct={(channelId, customer) =>
						start(async () => {
							const accessToken = currentSession()?.accessToken;
							if (!accessToken)
								throw new Error("Your sign-in has expired - sign in again.");

							const accountId = await resolveCustomer(accessToken, channelId, customer);
							setActing({ channelId, accountId, ...(await exchangeForCustomer(accessToken, channelId, accountId)) });
						})
					}
					onStop={() => setActing(null)}
				/>
			)}

			{message && <p className="kz-explorer-message" role="alert">{message}</p>}
			{!session && publicSchema === null && (
				<p className="kz-explorer-message">
					The {apis[api].label} API's public schema comes with its next release{offerSignIn ? " - sign in to read the live one" : ""}.
				</p>
			)}

			<div className="kz-explorer-graphiql">
				{ready && (
					<GraphiQL
						// GraphiQL takes its page theme only when it starts, so a new Starlight theme starts it again
						key={`${api}:${session ? "live" : "public"}:${theme}`}
						transport={transport}
						schema={session ? undefined : publicSchema}
						storage={storage}
						defaultQuery={apis[api].example}
						defaultTheme={theme}
						forcedTheme={theme}
						isHeadersEditorEnabled
					/>
				)}
			</div>
		</div>
	);
}

function ActAsCustomer({ acting, onAct, onStop }) {
	const [channelId, setChannelId] = useState("");
	const [customer, setCustomer] = useState("");

	if (acting) {
		return (
			<div className="kz-explorer-act kz-explorer-acting">
				<span>
					Acting for customer <code>{acting.accountId}</code> on channel <code>{acting.channelId}</code>
				</span>
				<button type="button" onClick={onStop}>Stop</button>
			</div>
		);
	}

	return (
		<form
			className="kz-explorer-act"
			onSubmit={e => {
				e.preventDefault();
				onAct(channelId.trim(), customer);
			}}
		>
			<span>Act for a customer:</span>
			<input aria-label="Channel id" placeholder="Channel id" value={channelId} onChange={e => setChannelId(e.target.value)} required />
			<input aria-label="Customer" placeholder="Account id or customer reference" value={customer} onChange={e => setCustomer(e.target.value)} required />
			<button type="submit">Act for customer</button>
		</form>
	);
}

// GraphiQL in the theme Starlight shows - which its theme picker can change at any time
function useStarlightTheme() {
	const read = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
	const [theme, setTheme] = useState(read);

	useEffect(() => {
		const observer = new MutationObserver(() => setTheme(read()));
		observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
		return () => observer.disconnect();
	}, []);

	return theme;
}

// Starlight owns the page's theme, and GraphiQL writes its own to <html data-theme>, so GraphiQL never keeps one
const themeKey = "graphiql:theme";

function namespacedStorage(prefix) {
	const keys = () => Object.keys(localStorage).filter(x => x.startsWith(prefix));
	return {
		getItem: key => (key === themeKey ? null : localStorage.getItem(prefix + key)),
		setItem: (key, value) => key !== themeKey && localStorage.setItem(prefix + key, value),
		removeItem: key => localStorage.removeItem(prefix + key),
		clear: () => keys().forEach(x => localStorage.removeItem(x)),
		get length() {
			return keys().length;
		},
	};
}
