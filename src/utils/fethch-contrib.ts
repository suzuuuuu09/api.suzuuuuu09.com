import { ofetch } from "ofetch";
import { contribSchema } from "@/schemas/contrib.schema";

const LEVEL_MAP: Record<string, number> = {
	NONE: 0,
	FIRST_QUARTILE: 1,
	SECOND_QUARTILE: 2,
	THIRD_QUARTILE: 3,
	FOURTH_QUARTILE: 4,
};

export const fetchContribData = async (
	username: string,
	to: string,
	from: string,
	token: string,
) => {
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

	// Github GraphQL APIを叩く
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

	const parsed = contribSchema.parse(response);
	const calendar =
		parsed.data.user.contributionsCollection.contributionCalendar;

	// contributionLevelを数値に変換
	const weeks = calendar.weeks.map((week) => {
		return {
			contributionDays: week.contributionDays.map((day) => ({
				date: day.date,
				contributionCount: day.contributionCount,
				contributionLevel: LEVEL_MAP[day.contributionLevel],
			})),
		};
	});

	return weeks;
};
