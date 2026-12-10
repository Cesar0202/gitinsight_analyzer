import axios from "axios";

const getHeaders = () => {
  const token = import.meta.env.VITE_GITHUB_TOKEN;
  return token ? { Authorization: `Bearer ${token.trim()}` } : {};
};

const getCached = (key) => {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setCached = (key, data) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
};

const fetchGitHub = (path) => {
  if (import.meta.env.PROD) {
    return axios.get(`/api/github?path=${encodeURIComponent(path)}`);
  }
  return axios.get(`https://api.github.com${path}`, { headers: getHeaders() });
};

/**
 * Service to interact with GitHub API.
 * Implements the Provider interface logic.
 */
export const GitHubProvider = {
  name: "github",

  async getUser(username) {
    const cacheKey = `gh_user_${username.toLowerCase()}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const res = await fetchGitHub(`/users/${username}`);
    const data = {
      id: res.data.id,
      name: res.data.name || res.data.login,
      login: res.data.login,
      avatar_url: res.data.avatar_url,
      bio: res.data.bio,
      followers: res.data.followers,
      public_repos: res.data.public_repos,
      html_url: res.data.html_url,
      platform: "github",
    };
    setCached(cacheKey, data);
    return data;
  },

  async getRepositories(username) {
    const cacheKey = `gh_repos_${username.toLowerCase()}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const res = await fetchGitHub(`/users/${username}/repos?per_page=100&sort=updated`);
    const data = res.data.map(repo => ({
      id: repo.id,
      name: repo.name,
      description: repo.description,
      language: repo.language,
      fork: repo.fork,
      topics: repo.topics || [],
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      html_url: repo.html_url,
    }));
    setCached(cacheKey, data);
    return data;
  },

  async getRepoLanguages(username, repositories) {
    const cacheKey = `gh_langs_${username.toLowerCase()}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const topRepos = repositories.filter((r) => !r.fork).slice(0, 8);
    const results = await Promise.allSettled(
      topRepos.map(repo =>
        fetchGitHub(`/repos/${username}/${repo.name}/languages`)
          .then(res => ({ name: repo.name, languages: res.data }))
      )
    );

    const langMap = {};
    results.forEach((result) => {
      if (result.status === "fulfilled") {
        langMap[result.value.name] = result.value.languages;
      }
    });
    setCached(cacheKey, langMap);
    return langMap;
  },
};
