import { z } from "zod";

export { errorResponseSchema } from "@/schemas/contrib";

const wakaTimeStatItemSchema = z.object({
	name: z.string(),
	total_seconds: z.number(),
	percent: z.number(),
	text: z.string(),
});

// 集計中（is_up_to_date: false）を先に判定するための軽量スキーマ
export const wakaTimePendingSchema = z.object({
	data: z.object({
		is_up_to_date: z.literal(false),
	}),
});

// WakaTime Stats API のレスポンススキーマ（projects / machines は取得対象外）
export const wakaTimeStatsSchema = z.object({
	data: z.object({
		range: z.string(),
		start: z.string(),
		end: z.string(),
		total_seconds: z.number(),
		daily_average: z.number(),
		human_readable_total: z.string(),
		human_readable_daily_average: z.string(),
		is_up_to_date: z.literal(true),
		languages: z.array(wakaTimeStatItemSchema),
		editors: z.array(wakaTimeStatItemSchema),
		operating_systems: z.array(wakaTimeStatItemSchema),
	}),
});

export type WakaTimeStatsResponse = z.infer<typeof wakaTimeStatsSchema>;

export const wakaTimeResponseItemSchema = z.object({
	name: z.string(),
	totalSeconds: z.number(),
	percent: z.number(),
	text: z.string(),
});

// 公開レスポンスのスキーマ（GET /wakatime）
export const wakaTimeResponseSchema = z.object({
	range: z.string(),
	start: z.string(),
	end: z.string(),
	totalSeconds: z.number(),
	dailyAverageSeconds: z.number(),
	humanReadableTotal: z.string(),
	humanReadableDailyAverage: z.string(),
	languages: z.array(wakaTimeResponseItemSchema),
	editors: z.array(wakaTimeResponseItemSchema),
	operatingSystems: z.array(wakaTimeResponseItemSchema),
});
