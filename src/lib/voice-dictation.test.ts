import assert from "node:assert/strict";
import {
  joinSpokenText,
  mergeSpeechRecognitionResults,
  startVoiceDictation,
  type DictationErrorKind,
} from "./voice-dictation";

function testJoinSpokenText() {
  assert.equal(joinSpokenText("", "hello"), "hello");
  assert.equal(joinSpokenText("hi ", ""), "hi");
  assert.equal(joinSpokenText("I am", "sorry"), "I am sorry");
}

function testMergeSpeechRecognitionResults() {
  // Android cumulative duplication guard
  const dupResults = {
    length: 3,
    0: { isFinal: true, length: 1, 0: { transcript: "I am sorry", confidence: 0.92 } },
    1: {
      isFinal: true,
      length: 1,
      0: { transcript: "I am sorry aaj late ho gaya", confidence: 0.95 },
    },
    2: { isFinal: true, length: 1, 0: { transcript: "aaj late ho gaya", confidence: 0.91 } },
  };
  assert.equal(mergeSpeechRecognitionResults(dupResults), "I am sorry aaj late ho gaya");

  // Filter low-confidence final garbage while preserving valid interim text
  const filteredResults = {
    length: 2,
    0: { isFinal: true, length: 1, 0: { transcript: "um", confidence: 0.2 } },
    1: { isFinal: false, length: 1, 0: { transcript: "please talk to me" } },
  };
  assert.equal(mergeSpeechRecognitionResults(filteredResults), "please talk to me");
}

async function testUnsupportedWebViewDoesNotHang() {
  const g = globalThis as Record<string, unknown>;
  const prevWin = g.window;
  const prevNav = g.navigator;

  try {
    g.window = {};
    g.navigator = { userAgent: "Instagram Android WebView" };

    const errors: DictationErrorKind[] = [];
    let stoppedCount = 0;

    await startVoiceDictation({
      lang: "Hinglish",
      explicitPref: "Hinglish",
      onLiveTranscript: () => undefined,
      onSegmentBreak: () => undefined,
      onFinalChunk: () => undefined,
      onError: (kind) => errors.push(kind),
      onStop: () => {
        stoppedCount += 1;
      },
    });

    await new Promise((r) => setTimeout(r, 30));
    assert.deepEqual(errors, ["unsupported"]);
    assert.equal(stoppedCount, 1);
  } finally {
    g.window = prevWin;
    g.navigator = prevNav;
  }
}

async function testAndroidAndDeniedPermissionHandling() {
  const g = globalThis as Record<string, unknown>;
  const prevWin = g.window;
  const prevNav = g.navigator;

  try {
    const startedInstances: Array<{
      continuous: boolean;
      lang: string;
      triggerDenied: () => void;
    }> = [];

    class FakeSpeech {
      continuous = false;
      interimResults = false;
      lang = "";
      onstart: (() => void) | null = null;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        startedInstances.push({
          continuous: this.continuous,
          lang: this.lang,
          triggerDenied: () => this.onerror?.({ error: "not-allowed" }),
        });
      }
      stop() {}
    }

    g.window = {
      SpeechRecognition: FakeSpeech,
      sessionStorage: { getItem: () => null, setItem: () => undefined },
    };
    g.navigator = {
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/126.0 Mobile",
      mediaDevices: {
        getUserMedia: async () => {
          throw new Error("Permission denied");
        },
      },
    };

    const errors: DictationErrorKind[] = [];
    let stoppedCount = 0;

    const handle = await startVoiceDictation({
      lang: "Hinglish",
      explicitPref: "Hinglish",
      onLiveTranscript: () => undefined,
      onSegmentBreak: () => undefined,
      onFinalChunk: () => undefined,
      onError: (kind) => errors.push(kind),
      onStop: () => {
        stoppedCount += 1;
      },
    });

    assert.equal(startedInstances.length, 1);
    assert.equal(
      startedInstances[0].continuous,
      false,
      "Android must disable broken continuous=true",
    );
    assert.equal(startedInstances[0].lang, "hi-IN", "Hinglish must use bilingual hi-IN");

    startedInstances[0].triggerDenied();
    await new Promise((r) => setTimeout(r, 30));

    assert.deepEqual(errors, ["denied"]);
    assert.equal(stoppedCount, 1);
    handle.stop({ discard: true });
  } finally {
    g.window = prevWin;
    g.navigator = prevNav;
  }
}

testJoinSpokenText();
testMergeSpeechRecognitionResults();
await testUnsupportedWebViewDoesNotHang();
await testAndroidAndDeniedPermissionHandling();
console.log("ALL VOICE DICTATION UNIT TESTS PASSED (4/4)");
