# Project Rules: VoiceOver Studio

## Automatic Server Management (Port 7860)
The Voice Cloning Studio interface runs on `http://localhost:7860/` via `studio_app.py`.
- Whenever a new conversation starts, or if `http://localhost:7860/` is not reachable, immediately launch `python studio_app.py` in the background as a daemon process (`IsDaemon: true`).
- Ensure the user always has immediate access to `http://localhost:7860/` without needing to ask for a rerun.
- Never let the server stay down when interacting with the project.
