import type { z } from "zod";
import type {
	contribDataSchema,
	contribResponseDaySchema,
	contribResponseWeekSchema,
} from "@/schemas/contrib";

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

export type ContributionDay = z.infer<typeof contribResponseDaySchema>;

export type ContributionWeek = z.infer<typeof contribResponseWeekSchema>;

export type ContributionData = z.infer<typeof contribDataSchema>;
