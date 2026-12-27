import type { z } from "zod";
import type {
	repositoryResponseSchema,
	reposResponseSchema,
} from "@/schemas/repos";

export type Repository = z.infer<typeof repositoryResponseSchema>;

export type ReposData = z.infer<typeof reposResponseSchema>;
