import { describe, expect, it } from "vitest";
import { horizontalSwipeDirection, shouldHandleDateSwipe } from "./useHorizontalDateSwipe";

describe("horizontalSwipeDirection", () => {
  it("maps deliberate horizontal gestures to date directions", () => {
    expect(horizontalSwipeDirection({ x: 20, y: 100 }, { x: 100, y: 106 })).toBe("previous");
    expect(horizontalSwipeDirection({ x: 120, y: 100 }, { x: 40, y: 94 })).toBe("next");
  });

  it("ignores short or mostly vertical gestures", () => {
    expect(horizontalSwipeDirection({ x: 20, y: 100 }, { x: 50, y: 102 })).toBeUndefined();
    expect(horizontalSwipeDirection({ x: 20, y: 100 }, { x: 90, y: 180 })).toBeUndefined();
  });

  it("responds to a deliberate swipe without requiring a long drag", () => {
    expect(horizontalSwipeDirection({ x: 20, y: 100 }, { x: 68, y: 104 })).toBe("previous");
    expect(horizontalSwipeDirection({ x: 100, y: 100 }, { x: 52, y: 96 })).toBe("next");
  });

  it("handles full-page swipes unless a child gesture has claimed the touch", () => {
    expect(shouldHandleDateSwipe("next", true)).toBe(false);
    expect(shouldHandleDateSwipe("previous", true)).toBe(false);
    expect(shouldHandleDateSwipe("next", false)).toBe(true);
    expect(shouldHandleDateSwipe("previous", false)).toBe(true);
  });
});
