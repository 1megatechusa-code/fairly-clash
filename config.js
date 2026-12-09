// Fairly Clash — public settings. Everything in this file is visible to anyone.
// NEVER put a secret here (YouTube stream key, Daily API key, tokens).
// Secrets are typed into the producer page at show time and kept only in that browser tab.
window.FC_CONFIG = {
  // Daily room every page joins.
  roomUrl: "https://fc-test.daily.co/showtest001",

  // Shown on the viewer page and to callers. The producer can change it live.
  episodeTitle: "Fairly Clash — Test Episode",

  // Default name tags (each caller can type their own name before joining).
  callerAName: "Caller A",
  callerBName: "Caller B",

  // LATER: when the show streams to YouTube Live, put the live video ID here
  // (the part after watch?v= in the YouTube link). When set, the viewer page
  // shows the YouTube player instead of watching through the Daily room.
  youtubeVideoId: ""
};
