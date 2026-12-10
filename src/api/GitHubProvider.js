import axios from 'axios';

/**
 * Service to interact with GitHub API.
 * Implements the Provider interface logic.
 */
export const GitHubProvider = {
  name: 'github',
  
  async getUser(username) {
    const res = await axios.get(`https://api.github.com/users/${username}`);
    return {
      id: res.data.id,
      name: res.data.name || res.data.login,
      login: res.data.login,
      avatar_url: res.data.avatar_url,
      bio: res.data.bio,
      followers: res.data.followers,
      public_repos: res.data.public_repos,
      html_url: res.data.html_url,
      platform: 'github'
    };
  },

  async getRepositories(username) {
    const res = await axios.get(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`);
    return res.data.map(repo => ({
      id: repo.id,
      name: repo.name,
      description: repo.description,
      language: repo.language,
      fork: repo.fork,
      topics: repo.topics || [],
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      html_url: repo.html_url
    }));
  },

  async getRepoLanguages(username, repositories) {
    const topRepos = repositories.filter(r => !r.fork).slice(0, 8);
    const results = await Promise.allSettled(
      topRepos.map(repo =>
        axios.get(`https://api.github.com/repos/${username}/${repo.name}/languages`)
          .then(res => ({ name: repo.name, languages: res.data }))
      )
    );

    const langMap = {};
    results.forEach(result => {
      if (result.status === 'fulfilled') {
        langMap[result.value.name] = result.value.languages;
      }
    });
    return langMap;
  }
};
