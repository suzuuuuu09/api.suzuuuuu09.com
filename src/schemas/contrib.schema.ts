import { z } from "zod";

// ContributionLevelで使われる
const contributionLevelEnum = z.enum([
	"NONE",
	"FIRST_QUARTILE",
	"SECOND_QUARTILE",
	"THIRD_QUARTILE",
	"FOURTH_QUARTILE",
]);

// GithubのContributionsCollectionのスキーマ
export const contribSchema = z.object({
	data: z.object({
		user: z.object({
			contributionsCollection: z.object({
				contributionCalendar: z.object({
					weeks: z.array(
						z.object({
							contributionDays: z.array(
								z.object({
									date: z.string(),
									contributionCount: z.number(),
									contributionLevel: contributionLevelEnum,
								}),
							),
						}),
					),
				}),
			}),
		}),
	}),
});

export type ContribSchema = z.infer<typeof contribSchema>;
