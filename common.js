// Shared helpers for the caller, viewer and producer pages.
(function () {
  "use strict";
  const ONCALL_KEY = "fc-oncall-heartbeat";

  const FC = {
    cfg: window.FC_CONFIG,

    roleOf(p) {
      return p && p.userData && typeof p.userData === "object" ? p.userData.role : undefined;
    },

    // The participant in a seat ("A" or "B"). If two people opened the same link,
    // the one who joined first keeps the seat.
    seat(call, role) {
      const all = Object.values(call.participants());
      const inSeat = all.filter((p) => FC.roleOf(p) === role);
      inSeat.sort((x, y) => new Date(x.joined_at || 0) - new Date(y.joined_at || 0));
      return inSeat[0] || null;
    },

    trackOf(p, kind) {
      const t = p && p.tracks && p.tracks[kind];
      if (!t) return null;
      if (t.state === "playable" || (p.local && t.state === "sendable")) return t.persistentTrack || t.track || null;
      return null;
    },

    // Put a participant's video into a <video> element, only re-binding when the track changes.
    setVideo(videoEl, p) {
      const track = FC.trackOf(p, "video");
      const current = videoEl.srcObject && videoEl.srcObject.getVideoTracks()[0];
      if (track && current !== track) {
        videoEl.srcObject = new MediaStream([track]);
        videoEl.play().catch(() => {});
      } else if (!track && videoEl.srcObject) {
        videoEl.srcObject = null;
      }
      return !!track;
    },

    // Keep one hidden <audio> per remote participant who is sending audio.
    syncAudio(call, holder, allow) {
      const want = new Map();
      for (const p of Object.values(call.participants())) {
        if (p.local) continue;
        if (allow && !allow(p)) continue;
        const t = FC.trackOf(p, "audio");
        if (t) want.set(p.session_id, t);
      }
      for (const el of Array.from(holder.querySelectorAll("audio"))) {
        const t = want.get(el.dataset.sid);
        const cur = el.srcObject && el.srcObject.getAudioTracks()[0];
        if (!t || cur !== t) el.remove();
        else want.delete(el.dataset.sid);
      }
      for (const [sid, t] of want) {
        const el = document.createElement("audio");
        el.autoplay = true;
        el.dataset.sid = sid;
        el.srcObject = new MediaStream([t]);
        holder.appendChild(el);
        el.play().catch(() => {});
      }
    },

    // Echo guard: a caller page writes a heartbeat; the viewer page checks it.
    startOnCallHeartbeat() {
      const beat = () => { try { localStorage.setItem(ONCALL_KEY, String(Date.now())); } catch (e) {} };
      beat();
      const id = setInterval(beat, 2000);
      return () => { clearInterval(id); try { localStorage.removeItem(ONCALL_KEY); } catch (e) {} };
    },
    isOnCallInThisBrowser() {
      try {
        const v = Number(localStorage.getItem(ONCALL_KEY) || 0);
        return Date.now() - v < 6000;
      } catch (e) { return false; }
    },

    // Show state (LIVE / off air, episode title) travels as Daily app messages.
    // The producer page is the source of truth and answers "hello" from anyone who joins.
    listenState(call, onState) {
      call.on("app-message", (ev) => {
        const d = ev && ev.data;
        if (d && d.type === "fc-state") onState({ live: !!d.live, title: String(d.title || FC.cfg.episodeTitle) });
      });
    },
    askForState(call) {
      try { call.sendAppMessage({ type: "fc-hello" }, "*"); } catch (e) {}
    },

    makeCall(extra) {
      if (!window.Daily) throw new Error("The video library didn't load. Check your connection and reload.");
      return window.Daily.createCallObject(Object.assign({ subscribeToTracksAutomatically: true }, extra || {}));
    },

    errorText(e) {
      const m = (e && (e.errorMsg || e.message || (e.error && e.error.msg))) || String(e || "Unknown error");
      if (/permission|NotAllowed/i.test(m)) return "Camera or microphone permission was blocked. Allow it in your browser settings and try again.";
      return m;
    },

    esc(s) {
      return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }
  };

  window.FC = FC;
})();
