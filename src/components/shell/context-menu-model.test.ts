import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BACKGROUNDS,
  NEW_ISSUE_URL,
  hardReset,
  pickBackground,
  resetAnimations,
  viewSourceUrl,
} from "./context-menu-model";
import {
  INTRO_SEEN_KEY,
  MODE_INTRO_KEYS,
  markIntroSeen,
} from "@/features/observatory-boot/boot-state";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
  };
}

describe("view source", () => {
  it("points at the shell file for each screen on master", () => {
    expect(viewSourceUrl("engineer")).toBe(
      "https://github.com/Mystify7777/Mystify/blob/master/src/features/engineer/engineer-desktop.tsx",
    );
    expect(viewSourceUrl("gateway")).toContain("/blob/master/src/");
  });

  it("only links to files that exist in the repository", () => {
    for (const env of [
      "gateway",
      "recruiter",
      "explorer",
      "engineer",
    ] as const) {
      const path = viewSourceUrl(env).split("/blob/master/")[1];
      expect(existsSync(path), path).toBe(true);
    }
  });

  it("uses the confirmed new-issue link", () => {
    expect(NEW_ISSUE_URL).toBe(
      "https://github.com/Mystify7777/Mystify/issues/new",
    );
  });
});

describe("pickBackground", () => {
  const two = ["/a.webp", "/b.webp"];
  const three = ["/a.webp", "/b.webp", "/c.webp"];

  it("returns null when there is nothing else to switch to", () => {
    expect(pickBackground(["/a.webp"], null)).toBeNull();
    expect(pickBackground([], null)).toBeNull();
  });

  it("never returns the current background", () => {
    expect(pickBackground(two, null, () => 0)).toBe("/b.webp");
    expect(pickBackground(two, "/b.webp", () => 0)).toBe("/a.webp");
    for (const roll of [0, 0.4, 0.99]) {
      expect(pickBackground(three, "/b.webp", () => roll)).not.toBe("/b.webp");
    }
  });

  it("can reach every other background", () => {
    expect(pickBackground(three, "/a.webp", () => 0)).toBe("/b.webp");
    expect(pickBackground(three, "/a.webp", () => 0.99)).toBe("/c.webp");
  });

  it.each(Object.entries(BACKGROUNDS))(
    "lists the CSS default first and distinct files that exist for %s",
    (environment, images) => {
      expect(images[0]).toBe(`/images/backgrounds/${environment}.webp`);
      expect(new Set(images).size).toBe(images.length);
      for (const url of images) {
        expect(existsSync(`public${url}`), url).toBe(true);
      }
    },
  );
});

describe("resetAnimations", () => {
  it("clears the intro flags and nothing else", () => {
    const storage = memoryStorage({
      "observatory.mode": "engineer",
      "mystify-observatory:visits": "4",
    });
    markIntroSeen(INTRO_SEEN_KEY, storage);
    for (const key of Object.values(MODE_INTRO_KEYS))
      markIntroSeen(key, storage);

    resetAnimations(storage);

    expect(storage.getItem(INTRO_SEEN_KEY)).toBeNull();
    for (const key of Object.values(MODE_INTRO_KEYS)) {
      expect(storage.getItem(key)).toBeNull();
    }
    expect(storage.getItem("observatory.mode")).toBe("engineer");
    expect(storage.getItem("mystify-observatory:visits")).toBe("4");
  });
});

describe("hardReset", () => {
  it("clears this site's keys in both storages and leaves others alone", () => {
    const local = memoryStorage({
      "observatory.mode": "explorer",
      "observatory.dockOrder": "[]",
      "mystify-observatory:visits": "9",
      "mystify-observatory:intro-seen": "1",
      "someone-else": "keep",
    });
    const session = memoryStorage({
      "mystify-observatory:visit-counted": "1",
      "observatory.background": "{}",
      theme: "keep",
    });

    hardReset(local, session);

    expect(local.length).toBe(1);
    expect(local.getItem("someone-else")).toBe("keep");
    expect(session.length).toBe(1);
    expect(session.getItem("theme")).toBe("keep");
  });
});
