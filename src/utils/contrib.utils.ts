import { ofetch } from "ofetch";
import { contribSchema } from "@/schemas/contrib.schema";
import { LEVEL_MAP, type ContributionWeek } from "@/types/contrib.types";

export const fetchContribData = async (
	username: string,
	to: string,
	from: string,
	token: string,
): Promise<ContributionWeek[]> => {
	// Contributionの情報をGraphQLクエリ
	const query = `
		query($u: String!, $from: DateTime, $to: DateTime) {
			user(login: $u) {
				contributionsCollection(from: $from, to: $to) {
					contributionCalendar {
						weeks {
							contributionDays {
								date
								contributionCount
								contributionLevel
							}
						}
					}
				}
			}
		}
	`;

	const response = await ofetch("https://api.github.com/graphql", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"User-Agent": username,
			Authorization: `Bearer ${token}`,
		},
		body: {
			query,
			variables: {
				u: username,
				from,
				to,
			},
		},
	});

	// スキーマでレスポンスを検証
	const parsed = contribSchema.parse(response);

	// カレンダー情報を抽出
	const calendar =
		parsed.data.user.contributionsCollection.contributionCalendar;

	// レベルを数値に変換して返す
	const weeks = calendar.weeks.map((week) => ({
		contributionDays: week.contributionDays.map((day) => ({
			date: day.date,
			contributionCount: day.contributionCount,
			// レベルを数値に変換
			contributionLevel: LEVEL_MAP[day.contributionLevel] ?? 0,
		})),
	}));

	return weeks;
};
