// services/githubService.js
const axios = require("axios");
const simpleGit = require("simple-git");

async function createRepository(token, repoName) {
  const response = await axios.post(
    "https://api.github.com/user/repos",
    {
      name: repoName,
      private: false,
      auto_init: false,
      description: `Deployed via MyBuilder on ${new Date().toLocaleDateString()}`,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );
  return {
    repoUrl: response.data.html_url,
    cloneUrl: response.data.clone_url,
    fullName: response.data.full_name,
  };
}

async function pushToGitHub(projectDir, token, username, repoName) {
  const git = simpleGit(projectDir);
  await git.addConfig("user.name", username);
  await git.addConfig("user.email", `${username}@users.noreply.github.com`);
  await git.init();
  await git.add(".");
  await git.commit("Initial commit — deployed via MyBuilder 🚀");
  const remoteUrl = `https://${username}:${token}@github.com/${username}/${repoName}.git`;
  await git.addRemote("origin", remoteUrl);
  await git.push("origin", "HEAD:main", ["--force"]);
}

module.exports = { createRepository, pushToGitHub };
