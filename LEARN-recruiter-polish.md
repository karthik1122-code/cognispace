# What changed on the recruiter-polish branch

Only the README changed. No code, no UI.

1. **An "At a glance" section at the top.** It says what makes the project hard (never losing writing, and keeping AI text and answers honest), then a table of each problem, what the app does about it, and the exact test that checks it:
   - stale saves return 409 (`server/tests/api.test.js`)
   - the "found nothing, no AI call" case (`server/tests/workspace.test.js`)
   - Gemini streaming, errors and fallback (`server/tests/ai.test.js`)
2. **The test count is stated as it is:** 45 API tests, all passing, plus lint, build and a Playwright journey in CI.
3. **Honest limits:** no real-time multiplayer, and AI needs a Gemini key on the server.
4. **A Mermaid diagram** of the flow: React app on Vercel, Express API on Render, MongoDB, BM25 search, then Gemini.
5. **A "Run the tests" block** with the two commands.

CI was already running lint, build, API tests and the browser journey, so it was left as it was.

## If an interviewer asks

- **"Are these your numbers?"** Yes. Each one is printed by a command in the table, and you can run it in front of them. Never quote a number you can't reproduce.
- **"Why do you list limits?"** Because a number without its catch is misleading. Saying the limit first shows you understand what the number does and doesn't prove.
- **"What does the diagram show?"** Walk it left to right: where a request enters, what checks it passes, where data is stored.
