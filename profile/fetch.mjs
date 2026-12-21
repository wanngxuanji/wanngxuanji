import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeGraphQLUser } from './lib/metrics.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');

const GRAPHQL_QUERY = `
  query ProfileStats($login: String!) {
    user(login: $login) {
      followers {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        restrictedContributionsCount
        totalPullRequestContributions
        totalIssueContributions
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
      repositories(
        ownerAffiliations: OWNER
        isFork: false
        first: 100
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

async function main() {
  const profileToken = process.env.PROFILE_TOKEN?.trim();
  const githubToken = process.env.GITHUB_TOKEN?.trim();
  const token = profileToken || githubToken;
  if (!token) {
    console.log(
      'Neither PROFILE_TOKEN nor GITHUB_TOKEN is set; skipping GitHub API fetch (renderer will use existing or sample data).'
    );
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;
  if (!username) {
    throw new Error('Missing "username" in profile/config.json');
  }

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`,
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: username },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL API failed (${response.status}): ${body.slice(0, 300)}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${payload.errors.map((e) => e.message).join('; ')}`);
  }
  if (!payload.data?.user) {
    throw new Error(`GitHub user "${username}" not found`);
  }

  const normalized = normalizeGraphQLUser(payload.data.user, username);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  const scopeNote = profileToken ? 'PROFILE_TOKEN (public + private)' : 'GITHUB_TOKEN (public)';
  console.log(
    `Fetched GitHub profile data for "${username}" via ${scopeNote} -> ${path.relative(process.cwd(), OUTPUT_PATH)}`
  );
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
