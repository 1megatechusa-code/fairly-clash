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
- Echo rule: callers must not open the watch page while on the call. The watch page detects a caller on the call in the same browser and keeps its sound off.

## Known limits of this test build
- The caller and producer links are unlisted, not locked. Anyone who finds them can join the room. Locking needs Daily meeting tokens from a small server (later phase).
- Viewers watch through the Daily room (receive-only). For a big audience, switch to YouTube Live by setting `youtubeVideoId` in `config.js`.
