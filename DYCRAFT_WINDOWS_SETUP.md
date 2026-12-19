# Local 3D video generation with DyCraft (Windows + WSL2)

This is an **optional local-render path**. The existing Instagram and 2D dinosaur workflows are unchanged.

## Important limits

- DyCraft's documented installation target is Linux x86_64, so on Windows use **WSL2 with Ubuntu**. It is not a native Windows install.
- DyCraft creates minute-long Blender animations from prompts. It is not an unlimited/free hosted video API.
- A local render uses your computer's CPU/GPU, memory, disk and electricity. CPU rendering is supported but can be slow. The project reports roughly 1–2 hours for a simple one-minute film in a typical example; complex character scenes can take longer.
- DyCraft runs Codex or Claude Code as an agent. Your existing ChatGPT subscription should not be assumed to cover API usage; follow the project's current authentication and billing instructions. Never put API keys in this repository.
- GitHub Actions hosted runners are **not** used for the 3D render. GitHub is where you keep the project and can store the finished MP4 after a local render.

## 1. Install WSL2 + Ubuntu on Windows

Open PowerShell as Administrator and run:

```powershell
wsl --install -d Ubuntu
```

Restart Windows if asked, launch Ubuntu from the Start menu, and create the Linux username/password. Then in Ubuntu:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git ffmpeg bubblewrap socat
```

## 2. Install DyCraft inside Ubuntu

Follow the official instructions because dependencies and model integrations can change:

- https://github.com/jefftan969/dycraft
- https://github.com/jefftan969/dycraft/blob/main/docs/install.md

The documented setup uses Python 3.13, uv or conda, Blender 4.5, and DyCraft's install checks. Example:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
source "$HOME/.local/bin/env"
git clone https://github.com/jefftan969/dycraft.git
cd dycraft
uv venv --python 3.13 .venv
source .venv/bin/activate
uv pip install -e .
python -m dycraft.install check
python -m dycraft.install tools
python -m dycraft.install blender
python -m dycraft.install library
python -m dycraft.install check
```

Log in to the Codex or Claude Code CLI **inside WSL**, as required by DyCraft's official setup. Start with a short, simple test prompt before attempting a long film.

## 3. Generate a 3D dinosaur film

From the DyCraft directory, activate the environment and run:

```bash
source .venv/bin/activate
python -m dycraft.cli --backend codex --layer animation --max-hours 4 --prompt /mnt/c/path/to/instagram-auto-reels/prompts/dinosaur-3d-brief.md
```

Replace the example path with the actual Windows repository path as seen from WSL (for example, `C:\Users\YOURNAME\...` becomes `/mnt/c/Users/YOURNAME/...`). If using Claude Code, DyCraft documents `--backend claude`.

The finished run directory contains `film.mp4`, `animation.blend`, and a run README. Copy the MP4 into this repository's `output/` folder when it is complete.

## 4. Save the finished video to GitHub

For a first test, use GitHub's web interface to upload the MP4 as a Release asset or use Git LFS for large videos. Avoid committing large MP4 files directly to normal Git history. The current repository's GitHub Actions artifact is temporary and expires after its configured retention period.

## 5. Suggested first test

Generate one 10–20 second scene first (for example, a friendly cartoon dinosaur walking through a prehistoric forest). Check render time, visual quality, and available disk space before attempting a 4-minute film.

## Troubleshooting

- If WSL reports a sandbox/AppArmor issue, follow DyCraft's official install guide. Do not disable sandboxing casually.
- If a render is too slow, reduce scene complexity, resolution, or duration; use a supported GPU if available.
- Keep all credentials in your local WSL environment. Never commit `.env`, API keys, access tokens, or login files.
