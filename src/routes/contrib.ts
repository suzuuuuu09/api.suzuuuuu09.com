import { Hono } from "hono";
import { cache } from "hono/cache";
import { CONTRIB_CONFIG } from "@/consts";
import { getRangeDate } from "@/utils/date";
import { fetchContribData } from "@/utils/fethch-contrib";

interface Env {
	GITHUB_TOKEN: string;
}

const contrib = new Hono<{ Bindings: Env }>();

contrib.get("/", cache(CONTRIB_CONFIG.CACHE), async (c) => {
	const username = CONTRIB_CONFIG.USERNAME;

	// 今日からの1年間の貢献データを取得
	const { from, to } = getRangeDate();

	// データを取得
	const data = await fetchContribData(username, to, from, c.env.GITHUB_TOKEN);

	if (data) {
		return c.json({
			username,
			from,
			to,
			weeks: data,
		});
	} else {
		return c.json({ error: "Failed to fetch contribution data" }, 500);
	}
});

export default contrib;
