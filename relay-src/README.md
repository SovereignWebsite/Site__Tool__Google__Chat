# Chat relay (source only, not published)

Moved from Site__Tool__Google__Drive chat-staging/relay/ (a.drive, 25 Nov 2026) by cl-1.google.tools, 12 Dec 2026. The design, threat model and security.b's review are in that repository's docs/chat-plan.md. Nothing here is served by the site yet: the relay page waits on the lane decisions recorded there. Tests: tools/test-relay.mjs, test-laneclient.mjs, test-opener.mjs, test-relaykeys.mjs (test-lane.mjs needs the published lane.entry/2 vectors file as its argument).
