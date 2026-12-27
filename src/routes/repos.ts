import { Hono } from "hono";
import { cache } from "hono/cache";
import { describeRoute, resolver } from "hono-openapi";
import { REPOS_CONFIG } from "@/consts";
import { fetchRepos } from "@/lib/repos";
import { errorResponseSchema } from "@/schemas/contrib";
import { reposResponseSchema } from "@/schemas/repos";

interface Env {
	GITHUB_TOKEN: string;
}

const repos = new Hono<{ Bindings: Env }>();

repos.get(
	"/",
	describeRoute({
		description:
			"Get pinned and public repositories for the configured GitHub user",
		responses: {
			200: {
				description: "Pinned and public repositories",
				content: {
					"application/json": {
						schema: resolver(reposResponseSchema),
					},
				},
			},
			500: {
				description: "Failed to fetch repositories",
				content: {
					"application/json": {
						schema: resolver(errorResponseSchema),
					},
				},
			},
		},
	}),
	cache(REPOS_CONFIG.CACHE),
	async (c) => {
		try {
			const data = await fetchRepos(REPOS_CONFIG.USERNAME, c.env.GITHUB_TOKEN);

			return c.json(data);
		} catch (error) {
			console.error("Failed to fetch repositories:", error);
			return c.json({ error: "Failed to fetch repositories" }, 500);
		}
	},
);

export default repos;
