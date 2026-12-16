const { test, expect } = require("@playwright/test");

const gamePath = "/games/bokunohoshi/index.html";

function makeWavData() {
  const sampleRate = 8000;
  const samples = sampleRate;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) {
    const envelope = Math.min(1, i / 200) * Math.min(1, (samples - i) / 200);
    const value = Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 5000 * envelope);
    data.writeInt16LE(value, i * 2);
  }

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const supabaseStub = `
(() => {
  const chartRows = ["easy", "medium", "hard"].map((difficulty) => ({
    difficulty,
    is_published: true,
    chart: {
      difficulty,
      bpm: 120,
      lanes: 4,
      notes: [{ lane: 0, time: 0, type: "tap" }]
    }
  }));

  window.supabase = {
    createClient() {
      return {
        auth: {
          getSession: async () => ({ data: { session: null }, error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
          signOut: async () => ({ error: null })
        },
        from(table) {
          const query = {
            select() { return this; },
            eq() { return this; },
            order() { return this; },
            limit() { return this; },
            maybeSingle: async () => ({ data: null, error: null }),
            insert: async () => ({ error: null }),
            upsert: async () => ({ error: null }),
            then(resolve, reject) {
              const data = table === "hoshi_charts" ? chartRows : [];
              return Promise.resolve({ data, error: null }).then(resolve, reject);
            }
          };
          return query;
        }
      };
    }
  };
})();
`;

async function preparePage(page) {
  await page.route("**/cdn.jsdelivr.net/npm/@supabase/supabase-js@2.95.0", route =>
    route.fulfill({ contentType: "application/javascript", body: supabaseStub })
  );
  await page.route("**/fonts.googleapis.com/**", route => route.abort());
  await page.route("**/fonts.gstatic.com/**", route => route.abort());
  await page.route("**/functions/v1/oco-stream-url", route =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        url: "https://media.test/hoshi-test.wav",
        stream_session_id: "playwright-session",
        stream_token: "playwright-token"
      })
    })
  );
  await page.route("**/functions/v1/oco-record-stream", route =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ counted: true })
    })
  );
  await page.route("https://media.test/hoshi-test.wav", route =>
    route.fulfill({ status: 200, contentType: "audio/wav", body: makeWavData() })
  );
  await page.addInitScript(() => {
    // Keep gameplay deterministic in headless browsers while allowing tests
    // to advance the mocked media clock and inspect OCO record requests.
    let mediaTime = 0;
    window.__hoshiSetAudioTime = value => { mediaTime = Number(value) || 0; };
    window.__ocoRecordRequests = 0;
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input?.url || "";
      if (url.includes("oco-record-stream")) window.__ocoRecordRequests++;
      return nativeFetch(input, init);
    };
    Object.defineProperty(HTMLMediaElement.prototype, "paused", {
      configurable: true,
      get: () => false
    });
    Object.defineProperty(HTMLMediaElement.prototype, "currentTime", {
      configurable: true,
      get: () => mediaTime,
      set: value => { mediaTime = Number(value) || 0; }
    });
    HTMLMediaElement.prototype.play = function () {
      this.dispatchEvent(new Event("playing"));
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {};
  });
}

test.beforeEach(async ({ page }) => {
  await preparePage(page);
});

test("home page loads with its stylesheet and navigation works", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto(gamePath);
  await expect(page.locator("#home-view")).toBeVisible();
  await expect(page.locator("#open-play")).toBeVisible();
  await expect(page.locator(".playfield")).toHaveCSS("background-image", /linear-gradient/);

  await page.locator("#open-play").click();
  await expect(page.locator("#difficulty-view")).toBeVisible();
  await expect(page.locator('[data-difficulty="medium"]')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("home screen loads the supplied reference artwork at its intended aspect ratio", async ({ page }) => {
  await page.goto(gamePath);
  const artwork = page.locator(".home-reference-art");
  await expect(artwork).toBeVisible();
  await expect.poll(() => artwork.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);

  const dimensions = await page.locator("#home-stage").evaluate(stage => ({
    width: stage.getBoundingClientRect().width,
    height: stage.getBoundingClientRect().height
  }));
  expect(dimensions.width / dimensions.height).toBeCloseTo(6791 / 3478, 2);
  await page.screenshot({ path: "test-results/boku-no-hoshi-home-desktop.png", fullPage: true });
});

test("a player can start a chart, hit a note, and reach the results screen", async ({ page }) => {
  await page.goto(gamePath);
  await page.locator("#open-play").click();
  await page.locator('[data-difficulty="medium"]').click();
  await expect(page.locator("#start-game")).toBeEnabled();

  await page.locator("#start-game").click();
  await expect(page.locator("#game-state-label")).toHaveText("プレイ中");
  await page.keyboard.press("d");

  await expect(page.locator("#result-view")).toBeVisible();
  await expect(page.locator("#result-score")).toHaveText("0001000");
  await expect(page.locator("#result-accuracy")).toHaveText("100.0%");
  await expect(page.locator("#result-rank")).toHaveText("S");
});

test("OCO stream counting requires 30 seconds of actual playback, not a seek", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.goto(gamePath);
  await page.evaluate(async () => {
    await window.hoshiStartGame({
      difficulty: "medium",
      notes: [{ lane: 0, time: 120, type: "tap" }]
    });
  });
  await expect(page.locator("#game-state-label")).toHaveText("プレイ中");

  // Jumping the playhead forward must not count as listening.
  await page.evaluate(() => {
    const audio = document.getElementById("game-audio");
    window.__hoshiSetAudioTime(30);
    audio.dispatchEvent(new Event("seeking"));
    audio.dispatchEvent(new Event("seeked"));
    audio.dispatchEvent(new Event("timeupdate"));
  });
  await page.clock.runFor(1000);
  expect(await page.evaluate(() => window.__ocoRecordRequests)).toBe(0);

  // Ten seconds of playback should not be enough.
  for (let second = 0; second < 10; second++) {
    await page.clock.runFor(1000);
    await page.evaluate(() => {
      const audio = document.getElementById("game-audio");
      window.__hoshiSetAudioTime(audio.currentTime + 1);
      audio.dispatchEvent(new Event("timeupdate"));
    });
  }

  // A pause must reset the playback baseline; paused time is not listening.
  await page.evaluate(() => document.getElementById("game-audio").dispatchEvent(new Event("pause")));
  await page.clock.runFor(10000);
  await page.evaluate(() => document.getElementById("game-audio").dispatchEvent(new Event("playing")));

  // Another 19 seconds still leaves the total below the 30-second threshold.
  for (let second = 0; second < 19; second++) {
    await page.clock.runFor(1000);
    await page.evaluate(() => {
      const audio = document.getElementById("game-audio");
      window.__hoshiSetAudioTime(audio.currentTime + 1);
      audio.dispatchEvent(new Event("timeupdate"));
    });
  }
  expect(await page.evaluate(() => window.__ocoRecordRequests)).toBe(0);

  // The request becomes eligible only after the 30th played second.
  await page.clock.runFor(1000);
  await page.evaluate(() => {
    const audio = document.getElementById("game-audio");
    window.__hoshiSetAudioTime(audio.currentTime + 1);
    audio.dispatchEvent(new Event("timeupdate"));
  });
  await page.clock.runFor(50);
  await expect.poll(() => page.evaluate(() => window.__ocoRecordRequests)).toBe(1);
});

test("the leaderboard page renders its empty state without backend access", async ({ page }) => {
  await page.goto("/games/bokunohoshi/leaderboard.html");
  await expect(page.locator("#ranking-title")).toHaveText("かんたん");
  await expect(page.locator("#leaderboard-list")).toContainText("まだスコアがありません");
});

test("the home page fits a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(gamePath);
  await expect(page.locator("#open-play")).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
