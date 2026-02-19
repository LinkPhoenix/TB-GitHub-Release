export interface GitHubAuthor {
  login: string;
  avatar_url: string;
  html_url: string;
}

export interface GitHubRelease {
  id: number;
  tag_name: string;
  name: string | null;
  body: string | null;
  html_url: string;
  published_at: string;
  created_at: string;
  updated_at: string;
  target_commitish: string;
  draft: boolean;
  prerelease: boolean;
  author: GitHubAuthor | null;
}

export interface StoredRelease {
  repo: string;
  tag_name: string;
  published_at: string;
  release_id: number;
  release_name: string | null;
  body: string | null;
  target_commitish: string;
  created_at: string;
  updated_at: string;
  author_login: string | null;
  author_avatar_url: string | null;
  author_url: string | null;
}
