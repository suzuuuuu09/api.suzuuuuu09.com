import { Hono } from "hono";
import { cache } from "hono/cache";
import { CONTRIB_CONFIG } from "@/consts";
import { getRangeDate } from "@/utils/date";
import { fetchContribData } from "@/utils/contrib.utils";

interface Env {
	GITHUB_TOKEN: string;
}

const contrib = new Hono<{ Bindings: Env }>();

contrib.get("/", cache(CONTRIB_CONFIG.CACHE), async (c) => {
	const username = CONTRIB_CONFIG.USERNAME;

	const { from, to } = getRangeDate();

	try {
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
			weeks: data,
		});
	} catch (error) {
		console.error("Failed to fetch contribution data:", error);
		return c.json({ error: "Failed to fetch contribution data" }, 500);
	}
});

export default contrib;
