# Contributing to Voice Clone Studio

Thank you for considering contributing to Voice Clone Studio!

## Development Setup

1. Ensure **Node.js 22+** and **FFmpeg** are installed on your machine.
2. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` if you want to customize `PORT` or `ALLOWED_ORIGIN`:
   ```bash
   cp .env.example .env
   ```
4. Start the local studio server:
   ```bash
   npm run dev
   ```

## Before Opening a Pull Request

- Run type-checking and compilation:
  ```bash
  npm run lint
  npm run build
  ```
- Never commit `.env` files, personal audio samples, generated renders, or credentials.
- Keep pull requests focused and include a short description of what changed and why.
