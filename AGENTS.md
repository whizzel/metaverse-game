# Rules for AI agents

For every AI agent and tool that works in this repo: Claude Code, Codex, Cursor, Copilot, Gemini and others. How the project works is in `README.md`, how to contribute is in `CONTRIBUTING.md`. Read both first.

## `main` only changes through a pull request

- Never commit on `main`. Never push to it: no `git push origin main`, no `HEAD:main`, no force push, no local merge and push.
- Before every commit run `git branch --show-current`. If it says `main`, make a branch first: `git switch -c <type>/<short-name>`. Your uncommitted changes come along.
- Push the branch and open a pull request into `main`.
- Do not merge or approve a pull request unless the person you work for asks for it in that same message.
- GitHub lets the owner, `whizzel`, push directly. **You are not the owner, even when you run with the owner's login.** GitHub will not stop you then, so this rule has to.
- Never change branch protection, collaborators or other repo settings unless you are asked to.

## Before you open a pull request

- `npm test` and `npm run build` pass. Say so honestly in the pull request, and also say what you did not test.
- If something visible changed, look at it in a real browser and add a picture.
- Update `README.md` when it is no longer true.

## Working on the campus

- One building per pull request. Never restyle all buildings at once.
- This is a real place. If you don't know where something stands or what it looks like, ask, or say clearly in the code and the pull request that it is a guess.
- Photos are for looking at only. Don't put photos, logos or personal details of people in the repo.
- Everything you see is built in code. No model or picture files.
- What is solid belongs in `shared/`, so the browser and the server agree on it. Never trust what a browser sends: the server checks it.
- Don't add a dependency when a few lines will do.

## Secrets

- Never commit `.env`, passwords, keys or tokens. New settings go in `.env.example` without the real value.
