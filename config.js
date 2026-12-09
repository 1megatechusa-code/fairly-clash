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
  youtubeVideoId: "",

  // "Next show" countdown on the watch page while off air. ISO date-time with
  // time zone, e.g. "2026-12-12T20:00:00-05:00". Leave "" for none. The producer
  // page can also set this live for everyone watching.
  nextShowAt: "",

  // Passcode lock for the caller and producer pages. Only salted PBKDF2 hashes
  // are stored here, never the passcodes. To change a passcode, ask Claude.
  passSalt: "c6ba9972bac958ff",
  callerPassHash: "4e59f9ff6f3845ae5ba0a180f3cf8bb0ccfaefbfeb0341dee9d9cff267279942",
  producerPassHash: "dda1c7bba7976daec1af6f966ef0c915ee462001135499f440d5eb3c6fc7c336"
};
