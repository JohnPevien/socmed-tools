# Social media tools

Two kinds of tools live here:

| | Web tools | Local tools |
|---|---|---|
| Where | The React app in `src/` | `scripts/` and `guides/`, run by a coding agent on your machine |
| What | Browser tools for social posts | Post images and carousels from a script; posts and a short video script from a YouTube link |
| Needs | A browser | A clone of this repository and the programs below |
| Accounts and keys | None. No server, no database | Your own coding agent. No other API key today; a tool that needs one will use yours, never a shared one |

## Local tools

Install [Node](https://nodejs.org) 22 or later, [pnpm](https://pnpm.io), [uv](https://docs.astral.sh/uv/getting-started/installation/) (for YouTube) and Chrome (for images). Then:

```sh
git clone https://github.com/JohnPevien/socmed-tools.git
cd socmed-tools
pnpm install
```

Open the folder in a coding agent that reads `AGENTS.md`, such as Claude Code or Codex, and ask:

- **Images:** paste a post script and say "make this a carousel".
- **YouTube:** paste a link and say "turn this into posts". The agent brings you post ideas to talk through, then writes the posts from your take.

The agent creates `brands/<brand>/` for your brand details and finished posts. Git ignores that folder, so it stays on your machine.

YouTube transcripts come from the video's captions, which is free and takes seconds. A video without captions is transcribed on your machine with Whisper, also free; the first time downloads a model of about 1.6 GB. Post about a video in your own words and credit its channel.

## Web tools

```sh
pnpm dev
```

## Tests

```sh
node --test scripts/*.test.mjs
```
