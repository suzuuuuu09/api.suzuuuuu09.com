import { z } from "zod";

export const contribSchema = z.object({
	data: z.object({
		user: z.object({
			contributionsCollection: z.object({
				contributionCalendar: z.object({
					weeks: z.array(
						z.object({
							contributionDays: z.array(
								z.object({
									date: z.string(), // 日付
									contributionCount: z.number(), // 貢献数

									// "NONE", "FIRST_QUARTILE", "SECOND_QUARTILE",
									// "THIRD_QUARTILE", "FOURTH_QUARTILE"
									// のデータで送られてくる
									contributionLevel: z.string(),
								}),
							),
						}),
					),
				}),
			}),
		}),
	}),
});
