# Fairly Clash — Phase 1 (test)

Live split-screen call-in show. Caller A on the left (pink), Caller B on the right (blue). No host on screen.

| Page | Link | Who |
|---|---|---|
| Watch (public) | `/` | Anyone |
| Caller A | `/caller.html?side=a` | First caller only |
| Caller B | `/caller.html?side=b` | Second caller only |
| Producer | `/producer.html` | Producer only |

- Built with plain HTML + [daily-js](https://docs.daily.co/reference/daily-js) 0.95.0 (call object, custom layout), loaded from unpkg with a pinned version and SRI hash.
- Settings that are safe to be public live in `config.js` (room URL, episode title, later the YouTube video ID).
- **No secrets in this repo, ever.** A YouTube stream key or Daily API key is typed into the producer page at show time (later phase).
- Producer referee tools: topic card, round timer (Start/Pause, +30 sec, Reset), Mute and Remove for each caller, next-show time.
- Watch page: "Next show" countdown while off air, share buttons (always share the watch link, never a caller link).
- Caller and producer pages ask for a passcode (separate codes). Only salted PBKDF2 hashes are in `config.js`.
- Echo rule: callers must not open the watch page while on the call. The watch page detects a caller on the call in the same browser and keeps its sound off.

## Known limits of this test build
- The passcode stops strangers who open a caller or producer link. It is not real security: the Daily room itself is public, so someone technical could join it directly, and producer commands (mute, remove, topic) are obeyed by the callers' own pages. Real locking needs a private Daily room plus meeting tokens from a small server (later phase).
- Viewers watch through the Daily room (receive-only). For a big audience, switch to YouTube Live by setting `youtubeVideoId` in `config.js`.
