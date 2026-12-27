import { Hono } from "hono";
import { cache } from "hono/cache";
import { describeRoute, resolver } from "hono-openapi";
import { CONTRIB_CONFIG } from "@/consts";
import { fetchContribData } from "@/lib/contrib";
import { getRangeDate } from "@/lib/date";
import { contribResponseSchema, errorResponseSchema } from "@/schemas/contrib";

interface Env {
	GITHUB_TOKEN: string;
}

export const createContribRoute = ({ deprecated = false } = {}) => {
	const contrib = new Hono<{ Bindings: Env }>();

	contrib.get(
		"/",
		describeRoute({
			deprecated,
			description: "Get contribution data for the configured GitHub user",
			responses: {
				200: {
					description: "Contribution data",
					content: {
						"application/json": {
							schema: resolver(contribResponseSchema),
						},
					},
				},
				500: {
					description: "Failed to fetch contribution data",
					content: {
						"application/json": {
							schema: resolver(errorResponseSchema),
						},
					},
				},
			},
		}),
		cache(CONTRIB_CONFIG.CACHE),
		async (c) => {
			const username = CONTRIB_CONFIG.USERNAME;

			const { from, to } = getRangeDate();

			try {
				// biome-ignore format: next-line
				// GIthubのAPIを叩いてコントリブーションのデータを取得
				const data = await fetchContribData(
				username,
				to,
				from,
				c.env.GITHUB_TOKEN
			);

				return c.json({
					username,
					from,
					to,
					total: data.total,
					weeks: data.weeks,
				});
			} catch (error) {
				console.error("Failed to fetch contribution data:", error);
				return c.json({ error: "Failed to fetch contribution data" }, 500);
			}
		},
	);

	return contrib;
};
