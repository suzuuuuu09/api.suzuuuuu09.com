import { ofetch } from "ofetch";
import { contribSchema } from "@/schemas/contrib";
import { type ContributionData, LEVEL_MAP } from "@/types/contrib";

export const fetchContribData = async (
	username: string,
	to: string,
	from: string,
	token: string,
): Promise<ContributionData> => {
	// Contributionの情報をGraphQLクエリ
	const query = `
		query($u: String!, $from: DateTime, $to: DateTime) {
			user(login: $u) {
				contributionsCollection(from: $from, to: $to) {
					contributionCalendar {
						totalContributions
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
		days: week.contributionDays.map((day) => ({
			date: day.date,
			count: day.contributionCount,
			// レベルを数値に変換
			level: LEVEL_MAP[day.contributionLevel] ?? 0,
		})),
	}));

	return {
		total: calendar.totalContributions,
		weeks,
	};
};
