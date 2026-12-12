# Chat API v0.2.0: security notes

- **The access token** stays in the module's memory: never IndexedDB, localStorage, sessionStorage, a cookie, a URL or a log (tools/test-chat.mjs checks IndexedDB is never opened). A reload or leaving the page signs the user out, so the redirect page should be the page that uses Chat.
- **Sent only** to chat.googleapis.com and, on sign-out, oauth2.googleapis.com (revoke, token in the body).
- **No wider token:** no include_granted_scopes, and a token returned with more scopes than asked is refused.
- **Scopes:** chat.spaces.readonly, chat.messages.readonly, chat.messages.create; the relay asks only for chat.spaces.readonly and chat.messages.create.
- **No protection against script on your own origin:** any script there can act with the token. A strict Content-Security-Policy with exact hosts and no third-party script is the real control.
- **Pin and check:** import a pinned version with its sha384 from versions.json or manifest.json; use latest/ for demos only.
