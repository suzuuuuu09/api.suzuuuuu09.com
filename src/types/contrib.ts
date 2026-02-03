type ContributionLevel =
	| "NONE"
	| "FIRST_QUARTILE"
	| "SECOND_QUARTILE"
	| "THIRD_QUARTILE"
	| "FOURTH_QUARTILE";

export const LEVEL_MAP: Record<ContributionLevel, number> = {
	NONE: 0,
	FIRST_QUARTILE: 1,
	SECOND_QUARTILE: 2,
	THIRD_QUARTILE: 3,
	FOURTH_QUARTILE: 4,
};

export interface ContributionDay {
	date: string;
	count: number;
	level: number;
}

export interface ContributionWeek {
	days: ContributionDay[];
}

export interface ContributionData {
	total: number;
	weeks: ContributionWeek[];
}
