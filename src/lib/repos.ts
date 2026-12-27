import { ofetch } from "ofetch";
import { type GitHubRepository, reposSchema } from "@/schemas/repos";
import type { ReposData, Repository } from "@/types/repos";

const REPOS_QUERY = `
	query($u: String!) {
		user(login: $u) {
			pinnedItems(first: 6, types: REPOSITORY) {
				nodes {
					...repositoryFields
				}
			}
			repositories(
				first: 100
				privacy: PUBLIC
				isFork: false
				isArchived: false
				ownerAffiliations: OWNER
				orderBy: { field: UPDATED_AT, direction: DESC }
			) {
				nodes {
					...repositoryFields
				}
			}
		}
	}

	fragment repositoryFields on Repository {
		name
		description
		url
		homepageUrl
		primaryLanguage {
			name
			color
		}
		stargazerCount
		repositoryTopics(first: 20) {
			nodes {
				topic {
					name
				}
			}
		}
		updatedAt
		isPrivate
		isArchived
		isFork
	}
`;

const selectPublic = (nodes: Array<GitHubRepository | null>) =>
	nodes
		.filter((repo) => repo !== null)
		.filter((repo) => repo.isPrivate === false);

const toRepository = (repo: GitHubRepository): Repository => ({
	name: repo.name,
	description: repo.description,
	url: repo.url,
	homepageUrl: repo.homepageUrl,
	primaryLanguage: repo.primaryLanguage && {
		name: repo.primaryLanguage.name,
		color: repo.primaryLanguage.color,
	},
	stargazerCount: repo.stargazerCount,
	topics: repo.repositoryTopics.nodes.map((node) => node.topic.name),
	updatedAt: repo.updatedAt,
});

export const fetchRepos = async (
	username: string,
	token: string,
): Promise<ReposData> => {
	if (!token) {
		throw new Error("GITHUB_TOKEN is required");
	}

	const response = await ofetch("https://api.github.com/graphql", {
		method: "POST",
		retry: false,
		headers: {
			"Content-Type": "application/json",
			"User-Agent": username,
			Authorization: `Bearer ${token}`,
		},
		body: {
			query: REPOS_QUERY,
			variables: { u: username },
		},
	});

	const { pinnedItems, repositories } = reposSchema.parse(response).data.user;

	return {
		pinned: selectPublic(pinnedItems.nodes).map(toRepository),
		repositories: selectPublic(repositories.nodes)
			.filter((repo) => repo.isArchived === false && repo.isFork === false)
			.map(toRepository),
	};
};
