import { z } from "zod";

// ContributionLevelで使われる
const contributionLevelEnum = z.enum([
	"NONE",
	"FIRST_QUARTILE",
	"SECOND_QUARTILE",
	"THIRD_QUARTILE",
	"FOURTH_QUARTILE",
]);

const contributionDaysSchema = z.object({
	date: z.string(),
	contributionCount: z.number(),
	contributionLevel: contributionLevelEnum,
});

const contributionWeekSchema = z.object({
	contributionDays: z.array(contributionDaysSchema),
});

// GithubのContributionsCollectionのスキーマ
export const contribSchema = z.object({
	data: z.object({
		user: z.object({
			contributionsCollection: z.object({
				contributionCalendar: z.object({
					totalContributions: z.number(),
					weeks: z.array(contributionWeekSchema),
				}),
			}),
		}),
	}),
});

export type ContributionType = z.infer<typeof contribSchema>;

export const contribResponseDaySchema = z.object({
	date: z.string(),
	count: z.number(),
	level: z.number(),
});

export const contribResponseWeekSchema = z.object({
	days: z.array(contribResponseDaySchema),
});

export const contribDataSchema = z.object({
	total: z.number(),
	weeks: z.array(contribResponseWeekSchema),
});

// 公開レスポンスのスキーマ（GET /github/contrib）
export const contribResponseSchema = z
	.object({
		username: z.string(),
		from: z.string(),
		to: z.string(),
	})
	.extend(contribDataSchema.shape);

// エラーレスポンスのスキーマ
export const errorResponseSchema = z.object({
	error: z.string(),
});
