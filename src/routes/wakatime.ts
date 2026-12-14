import { Hono } from "hono";
import { cache } from "hono/cache";
import { describeRoute, resolver } from "hono-openapi";
import { WAKATIME_CONFIG } from "@/consts";
import { fetchWakaTimeStats, WakaTimePendingError } from "@/lib/wakatime";
import {
	errorResponseSchema,
	wakaTimeResponseSchema,
} from "@/schemas/wakatime";

interface Env {
	WAKATIME_API_KEY: string;
}

const wakatime = new Hono<{ Bindings: Env }>();

wakatime.get(
	"/",
	describeRoute({
		description: "Get WakaTime stats for the last 7 days",
		responses: {
			200: {
				description: "WakaTime stats",
				content: {
					"application/json": {
						schema: resolver(wakaTimeResponseSchema),
					},
				},
			},
			503: {
				description: "WakaTime stats are currently being calculated",
				content: {
					"application/json": {
						schema: resolver(errorResponseSchema),
					},
				},
			},
			500: {
				description: "Failed to fetch WakaTime stats",
				content: {
					"application/json": {
						schema: resolver(errorResponseSchema),
					},
				},
			},
		},
	}),
	cache(WAKATIME_CONFIG.CACHE),
	async (c) => {
		try {
			const data = await fetchWakaTimeStats(c.env.WAKATIME_API_KEY);
			return c.json(data);
		} catch (error) {
			if (error instanceof WakaTimePendingError) {
				c.header("Cache-Control", "no-store");
				return c.json(
					{ error: "WakaTime stats are currently being calculated" },
					503,
				);
			}

			console.error("Failed to fetch WakaTime stats:", error);
			return c.json({ error: "Failed to fetch WakaTime stats" }, 500);
		}
	},
);

export default wakatime;
