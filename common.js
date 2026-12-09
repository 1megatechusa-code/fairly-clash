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

    // Is this app message from the producer page? (Cooperative check: a determined
    // person could fake it, but casual viewers can't change the show.)
    fromProducer(call, ev) {
      const p = ev && call.participants()[ev.fromId];
      return !!p && FC.roleOf(p) === "producer";
    },

    // Show state (LIVE / off air, title, topic, round timer, next show) travels as
    // Daily app messages. The producer page is the source of truth and answers
    // "hello" from anyone who joins.
    listenState(call, onState) {
      call.on("app-message", (ev) => {
        const d = ev && ev.data;
        if (!d || d.type !== "fc-state" || !FC.fromProducer(call, ev)) return;
        const t = d.timer || {};
        const remaining = Math.max(0, Number(t.remaining) || 0);
        onState({
          live: !!d.live,
          title: String(d.title || FC.cfg.episodeTitle).slice(0, 80),
          topic: String(d.topic || "").slice(0, 140),
          timer: {
            running: !!t.running,
            remaining: remaining,
            // Receivers count down against their own clock, so phone clocks don't need to agree.
            endsAt: t.running ? Date.now() + remaining * 1000 : null,
            shown: !!t.shown
          },
          nextShowAt: d.nextShowAt ? String(d.nextShowAt) : ""
        });
      });
    },
    askForState(call) {
      try { call.sendAppMessage({ type: "fc-hello" }, "*"); } catch (e) {}
    },

    // ---- Topic card + round timer bar (callers and viewers) ----
    timerLeft(timer) {
      if (!timer) return 0;
      if (timer.running && timer.endsAt) return Math.max(0, (timer.endsAt - Date.now()) / 1000);
      return Math.max(0, timer.remaining || 0);
    },
    fmtClock(sec) {
      const s = Math.ceil(sec);
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    },
    mountShowBar(afterEl) {
      const bar = document.createElement("div");
      bar.className = "showbar hidden";
      bar.innerHTML = '<span class="topic-label">TOPIC</span><span class="topic-text"></span><span class="clock" aria-live="off"></span>';
      afterEl.insertAdjacentElement("afterend", bar);
      let state = null;
      const paint = () => {
        const topic = state && state.topic;
        const timerOn = state && state.timer && state.timer.shown;
        bar.classList.toggle("hidden", !(topic || timerOn));
        if (!state) return;
        bar.querySelector(".topic-text").textContent = topic || "";
        bar.querySelector(".topic-label").classList.toggle("hidden", !topic);
        const clock = bar.querySelector(".clock");
        clock.classList.toggle("hidden", !timerOn);
        const left = FC.timerLeft(state.timer);
        clock.textContent = left <= 0 && timerOn ? "TIME" : FC.fmtClock(left) + (state.timer.running ? "" : " ⏸");
        clock.classList.toggle("low", timerOn && left <= 10);
      };
      setInterval(paint, 250);
      return { update(s) { state = s; paint(); }, el: bar };
    },

    // ---- "Next show" countdown text ----
    untilText(iso) {
      const t = Date.parse(iso || "");
      if (!t) return "";
      let s = Math.floor((t - Date.now()) / 1000);
      if (s <= 0) return "";
      const d = Math.floor(s / 86400); s -= d * 86400;
      const h = Math.floor(s / 3600); s -= h * 3600;
      const m = Math.floor(s / 60); s -= m * 60;
      if (d) return d + "d " + h + "h " + m + "m";
      if (h) return h + "h " + m + "m " + String(s).padStart(2, "0") + "s";
      return m + "m " + String(s).padStart(2, "0") + "s";
    },
    whenText(iso) {
      const t = Date.parse(iso || "");
      if (!t) return "";
      return new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    },

    // ---- Passcode lock (caller and producer pages) ----
    // Only a salted PBKDF2 hash of each passcode is in config.js, never the passcode.
    async hashPass(pass) {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey("raw", enc.encode(pass.trim().toLowerCase()), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(FC.cfg.passSalt || "fairly-clash"), iterations: 200000 }, key, 256);
      return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
    },
    // kind: "caller" or "producer". Resolves once the right passcode is entered
    // (remembered on this device afterwards).
    gate(kind) {
      const want = kind === "producer" ? FC.cfg.producerPassHash : FC.cfg.callerPassHash;
      const memKey = "fc-pass-" + kind;
      if (!want) return Promise.resolve();
      try { if (localStorage.getItem(memKey) === want) return Promise.resolve(); } catch (e) {}
      return new Promise((resolve) => {
        const wrap = document.createElement("div");
        wrap.className = "overlay gate";
        wrap.innerHTML = '<form class="card"><h1>' + (kind === "producer" ? "Producer" : "Caller") + ' passcode</h1>' +
          '<p>This page is for the show team. Enter the passcode you were given.</p>' +
          '<label>Passcode<input type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required></label>' +
          '<button class="btn primary" type="submit">Unlock</button><div class="err" role="alert"></div></form>';
        document.body.appendChild(wrap);
        const form = wrap.querySelector("form");
        const input = wrap.querySelector("input");
        const err = wrap.querySelector(".err");
        input.focus();
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          err.textContent = "Checking…";
          let h = "";
          try { h = await FC.hashPass(input.value); } catch (x) { err.textContent = "This browser can't check passcodes. Use Safari or Chrome."; return; }
          if (h === want) {
            try { localStorage.setItem(memKey, want); } catch (x) {}
            wrap.remove();
            resolve();
          } else {
            err.textContent = "That passcode isn't right.";
            input.select();
          }
        });
      });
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

    toast(msg) {
      const t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "status");
      t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 3500);
    },

    esc(s) {
      return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }
  };

  window.FC = FC;
})();
