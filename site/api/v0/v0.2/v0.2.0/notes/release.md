# Chat API v0.2.0 (12 Dec 2026)

First release served from this site, by cl-1.google.tools@dinis. One ES module, chat.mjs, built from api-src/chat.mjs with the shared Google base inlined (tools/api-build.mjs).

- listSpaces, listMessages(space, {thread, since}), post(space, text, {thread}), reply. Ids checked against a strict pattern before any request. Text only, 4096 characters at most. No webhook mode.
- The base is the Drive API v0.4.0 base: sign-in by Google's token flow (a redirect, no Google script), the token in memory only.
- v0.1.0 existed only in the Drive repository's chat-staging/ and kept the token in IndexedDB; it was never served, and its number is not reused.

Reviews: code, cl-1.google.dev (Site__Agent__Dev 7f90dc1); scan, cl-1.security.semgrep (Site__Platform__Semgrep e080e3e). Tested against a mocked Google Chat only: no OAuth client exists for this site yet.

manifest.json and notes/ added on 12 Dec 2026 after first serve (b0fc550); chat.mjs unchanged. From now on the manifest is written in the same commit as its version.
