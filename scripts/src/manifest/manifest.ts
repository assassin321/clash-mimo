import { consola } from "../shared/logger.ts";

// === Types ===

export type SupportedArch =
  | "windows-x86_64"
  | "windows-arm64"
  | "linux-aarch64"
  | "linux-amd64"
  | "darwin-arm64"
  | "darwin-x64";

export type ArchMapping = Record<SupportedArch, string>;

export type LatestVersionResolver = Promise<{
  name: string;
  version: string;
  archMapping: ArchMapping;
}>;

export interface GitHubReleaseAsset {
  name: string;
}

export interface GitHubRelease {
  tag_name: string;
  prerelease: boolean;
  assets: GitHubReleaseAsset[];
}

// === GitHub API helpers ===

const GITHUB_API_HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "clash-mimo",
};

async function githubFetch<T>(url: string): Promise<T> {
  const resp = await fetch(url, { headers: GITHUB_API_HEADERS });
  if (!resp.ok) {
    throw new Error(
      `GitHub API error: ${resp.statusText} (${resp.status}) — ${url}`,
    );
  }
  return resp.json() as Promise<T>;
}

async function getLatestRelease(owner: string, repo: string): Promise<string> {
  const data = await githubFetch<{ tag_name: string }>(
    `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
  );
  return data.tag_name;
}

function isValidVersion(version?: string): version is string {
  return Boolean(version && /^[A-Za-z0-9._+-]+$/.test(version));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractVersionFromAssetList(
  page: string,
  assetTemplate: string,
): string | undefined {
  const [prefix, suffix] = assetTemplate.split("{}");
  if (prefix === undefined || suffix === undefined) return undefined;

  const matcher = new RegExp(
    `${escapeRegExp(prefix)}([A-Za-z0-9._+-]+)${escapeRegExp(suffix)}`,
  );
  const matched = page.match(matcher)?.[1];
  return isValidVersion(matched) ? matched : undefined;
}

async function fetchText(url: string): Promise<string | undefined> {
  const resp = await fetch(url, { headers: GITHUB_API_HEADERS });
  if (!resp.ok) {
    return undefined;
  }
  return await resp.text();
}

// === Resolvers ===

export const resolveMihomo = async (): LatestVersionResolver => {
  const version = await getLatestRelease("MetaCubeX", "mihomo");
  consola.debug(`mihomo latest release: ${version}`);

  const archMapping: ArchMapping = {
    "windows-x86_64": "mihomo-windows-amd64-v2-{}.zip",
    "windows-arm64": "mihomo-windows-arm64-{}.zip",
    "linux-aarch64": "mihomo-linux-arm64-{}.gz",
    "linux-amd64": "mihomo-linux-amd64-v2-{}.gz",
    "darwin-arm64": "mihomo-darwin-arm64-{}.gz",
    "darwin-x64": "mihomo-darwin-amd64-v2-{}.gz",
  };

  return { name: "mihomo", version, archMapping };
};