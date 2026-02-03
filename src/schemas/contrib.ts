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
