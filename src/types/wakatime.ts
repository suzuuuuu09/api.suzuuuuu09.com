import type { z } from "zod";
import type {
	wakaTimeResponseItemSchema,
	wakaTimeResponseSchema,
} from "@/schemas/wakatime";

export type WakaTimeStatItem = z.infer<typeof wakaTimeResponseItemSchema>;

export type WakaTimeStatsData = z.infer<typeof wakaTimeResponseSchema>;
