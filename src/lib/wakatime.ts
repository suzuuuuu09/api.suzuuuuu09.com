import { ofetch } from "ofetch";
import { wakaTimePendingSchema, wakaTimeStatsSchema } from "@/schemas/wakatime";
import type { WakaTimeStatItem, WakaTimeStatsData } from "@/types/wakatime";

const WAKATIME_STATS_URL =
	"https://api.wakatime.com/api/v1/users/current/stats/last_7_days";

export class WakaTimePendingError extends Error {
	constructor(message = "WakaTime stats are currently being calculated") {
		super(message);
		this.name = "WakaTimePendingError";
	}
}

const mapStatItems = (
	items: Array<{
		name: string;
		total_seconds: number;
		percent: number;
		text: string;
	}>,
): WakaTimeStatItem[] =>
	items.map((item) => ({
		name: item.name,
		totalSeconds: item.total_seconds,
		percent: item.percent,
		text: item.text,
	}));

export const fetchWakaTimeStats = async (
	apiKey: string,
): Promise<WakaTimeStatsData> => {
	if (!apiKey) {
		throw new Error("WAKATIME_API_KEY is required");
	}

	const response = await ofetch.raw(WAKATIME_STATS_URL, {
		method: "GET",
		// ofetch は GET を既定で 1 回再試行し、429 のときも利用枠を余分に使うため無効にする。
		retry: false,
		headers: {
			// WakaTime rejects plugin API keys for reads; a personal OAuth token sent as Bearer is required.
			Authorization: `Bearer ${apiKey}`,
		},
	});

	if (response.status === 202) {
		throw new WakaTimePendingError();
	}

	if (wakaTimePendingSchema.safeParse(response._data).success) {
		throw new WakaTimePendingError();
	}

	const parsed = wakaTimeStatsSchema.parse(response._data);
	const stats = parsed.data;

	return {
		range: stats.range,
		start: stats.start,
		end: stats.end,
		totalSeconds: stats.total_seconds,
		dailyAverageSeconds: stats.daily_average,
		humanReadableTotal: stats.human_readable_total,
		humanReadableDailyAverage: stats.human_readable_daily_average,
		languages: mapStatItems(stats.languages),
		editors: mapStatItems(stats.editors),
		operatingSystems: mapStatItems(stats.operating_systems),
	};
};
