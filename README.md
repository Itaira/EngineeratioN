# Engineeration

A single-user, phone-first web app that keeps a second-year Electrical Engineering student excited about engineering. Every morning it serves a fresh drop: an EE lesson (Spark), a general-knowledge lesson (Wider World), tech news (Signal), a founder prompt and a weekly quest.

Start with [docs/main.md](docs/main.md): current state, architecture and links to every feature doc.

```bash
cp .env.example .env.local   # then fill it in
npm install
npm run seed                 # store a sample drop for today (no API key needed)
npm run dev                  # http://localhost:3000
npm test                     # Vitest
```
