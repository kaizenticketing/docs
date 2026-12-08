import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import react from "@astrojs/react";
import fs from "node:fs";
import { runGraphQLMarkdown } from "@graphql-markdown/cli";

export default defineConfig({
	site: "https://docs.ktckts.com",
	integrations: [
		// GraphQL-Markdown writes the API references (graphql.config.mjs) before starlight reads the pages; until a release
		// has written an API's schema/<api>.json, its reference is its overview alone
		{
			name: "api-references",
			hooks: {
				"astro:config:setup": async () => {
					for (const api of ["management", "commerce"]) {
						fs.rmSync(`./src/content/docs/api/${api}`, { recursive: true, force: true });
						if (fs.existsSync(`./schema/${api}.json`)) {
							await runGraphQLMarkdown({ id: api }, { force: true });
						} else {
							fs.mkdirSync(`./src/content/docs/api/${api}`, { recursive: true });
							fs.copyFileSync(`./src/api/${api}/index.md`, `./src/content/docs/api/${api}/index.md`);
						}
					}
				},
			},
		},
		starlight({
			title: "Kaizen Ticketing",
			description: "Guides for partners who integrate with the Kaizen Ticketing platform.",
			logo: {
				light: "./src/assets/kaizen-logo.png",
				dark: "./src/assets/kaizen-logo-dark.png",
				replacesTitle: true,
				alt: "Kaizen Ticketing",
			},
			favicon: "/favicon.png",
			customCss: ["./src/styles/custom.css"],
			head: [
				// starlight sets twitter:card to summary_large_image but ships no image,
				// so link unfurls in Slack and elsewhere come out bare without these
				{ tag: "meta", attrs: { property: "og:image", content: "https://docs.ktckts.com/og-image.png" } },
				{ tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
				{ tag: "meta", attrs: { property: "og:image:height", content: "630" } },
				{ tag: "meta", attrs: { name: "twitter:image", content: "https://docs.ktckts.com/og-image.png" } },
				{ tag: "link", attrs: { rel: "preconnect", href: "https://fonts.googleapis.com" } },
				{ tag: "link", attrs: { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: true } },
				{
					tag: "link",
					attrs: {
						rel: "stylesheet",
						href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap",
					},
				},
			],
			sidebar: [
				{
					label: "APIs",
					items: [
						// links among groups - Starlight's group label class gives them their look
						{ label: "Overview", link: "/api/", attrs: { class: "large" } },
						{ label: "API explorer", link: "/explorer/", attrs: { class: "large" } },
						{
							label: "Management",
							items: [
								{ label: "Overview", link: "/api/management/" },
								{ label: "kz", link: "/kz/" },
								{ label: "Operations", collapsed: true, items: [{ autogenerate: { directory: "api/management/operations" } }] },
								{ label: "Types", collapsed: true, items: [{ autogenerate: { directory: "api/management/types" } }] },
							],
						},
						{
							label: "Commerce",
							items: [
								{ label: "Overview", link: "/api/commerce/" },
								{ label: "Operations", collapsed: true, items: [{ autogenerate: { directory: "api/commerce/operations" } }] },
								{ label: "Types", collapsed: true, items: [{ autogenerate: { directory: "api/commerce/types" } }] },
							],
						},
					],
				},
				{ label: "Datafeeds", link: "/datafeeds/" },
				{ label: "Scheduled Exports", link: "/scheduled-exports/" },
			],
		}),
		// the API explorer's GraphiQL - src/pages/explorer.astro
		react(),
	],
});
