import { z } from "zod";

const primaryLanguageSchema = z
	.object({
		name: z.string(),
		color: z.string().nullable(),
	})
	.nullable();

const githubRepositorySchema = z.object({
	name: z.string(),
	description: z.string().nullable(),
	url: z.string(),
	homepageUrl: z.string().nullable(),
	primaryLanguage: primaryLanguageSchema,
	stargazerCount: z.number(),
	repositoryTopics: z.object({
		nodes: z.array(z.object({ topic: z.object({ name: z.string() }) })),
	}),
	updatedAt: z.string(),
	isPrivate: z.boolean(),
	isArchived: z.boolean(),
	isFork: z.boolean(),
});

const githubRepositoryConnectionSchema = z.object({
	nodes: z.array(githubRepositorySchema.nullable()),
});

export const reposSchema = z.object({
	data: z.object({
		user: z.object({
			pinnedItems: githubRepositoryConnectionSchema,
			repositories: githubRepositoryConnectionSchema,
		}),
	}),
});

export type GitHubRepository = z.infer<typeof githubRepositorySchema>;

export const repositoryResponseSchema = z.object({
	name: z.string(),
	description: z.string().nullable(),
	url: z.string(),
	homepageUrl: z.string().nullable(),
	primaryLanguage: primaryLanguageSchema,
	stargazerCount: z.number(),
	topics: z.array(z.string()),
	updatedAt: z.string(),
});

export const reposResponseSchema = z.object({
	pinned: z.array(repositoryResponseSchema),
	repositories: z.array(repositoryResponseSchema),
});
