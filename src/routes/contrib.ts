import { Hono } from "hono";
import { cache } from "hono/cache";
import { CONTRIB_CONFIG } from "@/consts";
import { fetchContribData } from "@/lib/contrib";
import { getRangeDate } from "@/lib/date";

interface Env {
	GITHUB_TOKEN: string;
}

const contrib = new Hono<{ Bindings: Env }>();

contrib.get("/", cache(CONTRIB_CONFIG.CACHE), async (c) => {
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
});

export default contrib;
