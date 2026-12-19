// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { startAnalytics } from "@/lib/analytics-client";
import {
  filterAnalyticsEvent,
  isLocalHost,
  sanitizeReferrer,
} from "@/lib/analytics-privacy";

describe("startAnalytics", () => {
  function env(
    referrer: string,
    hostname = "korabeland.com",
    pathname = "/about",
    enabled = true,
  ) {
    const document = { referrer } as Document;
    return {
      document,
      location: { host: hostname, hostname, pathname } as Location,
      enabled,
    };
  }

  it("starts the collector once with the filter and a sanitised referrer", () => {
    const inject = vi.fn();
    const e = env("https://news.example.com/story?token=SECRET");
    expect(startAnalytics(inject, e)).toBe(true);
    expect(inject).toHaveBeenCalledTimes(1);
    expect(inject.mock.calls[0][0].mode).toBe("production");
    expect(inject.mock.calls[0][0].beforeSend).toBe(filterAnalyticsEvent);
    expect(e.document.referrer).toBe("https://news.example.com/");
  });

  it("does not start when the shared layout marks a page private", () => {
    const inject = vi.fn();
    const e = env("", "korabeland.com", "/about", false);
    expect(startAnalytics(inject, e)).toBe(false);
    expect(inject).not.toHaveBeenCalled();
  });

  it("does not start on a developer machine", () => {
    const inject = vi.fn();
    const e = env("", "localhost");
    expect(startAnalytics(inject, e)).toBe(false);
    expect(inject).not.toHaveBeenCalled();
  });

  it.each([
    "/for/demo",
    "/dev/preview",
    "/keystatic/collection/posts",
    "/api/x",
  ])("does not load the collector for %s", (pathname) => {
    const inject = vi.fn();
    const e = env("", "korabeland.com", pathname);
    expect(startAnalytics(inject, e)).toBe(false);
    expect(inject).not.toHaveBeenCalled();
  });

  it("hides a same-site private referrer from the collector", () => {
    const inject = vi.fn();
    const e = env("https://korabeland.com/for/demo");
    startAnalytics(inject, e);
    expect(e.document.referrer).toBe("");
  });

  it("counts nothing if the referrer cannot be replaced", () => {
    const inject = vi.fn();
    const document = Object.freeze({
      referrer: "https://a.example.com/x?s=1",
    }) as Document;
    expect(
      startAnalytics(inject, {
        document,
        location: {
          host: "korabeland.com",
          hostname: "korabeland.com",
          pathname: "/about",
        } as Location,
        enabled: true,
      }),
    ).toBe(false);
    expect(inject).not.toHaveBeenCalled();
  });
});

describe("isLocalHost", () => {
  it.each(["localhost", "127.0.0.1", "::1", "foo.localhost"])(
    "%s is local",
    (h) => {
      expect(isLocalHost(h)).toBe(true);
    },
  );

  it.each(["korabeland.com", "preview-abc.vercel.app"])(
    "%s is not local",
    (h) => {
      expect(isLocalHost(h)).toBe(false);
    },
  );
});

describe("sanitizeReferrer", () => {
  const host = "korabeland.com";

  it("reduces a referrer to its origin", () => {
    expect(
      sanitizeReferrer(
        "https://www.linkedin.com/feed/update/abc?token=SECRET#x",
        host,
      ),
    ).toBe("https://www.linkedin.com/");
  });

  it.each([
    ["empty", ""],
    ["malformed", "::::"],
    ["a non-web scheme", "android-app://com.google.android.gm"],
    ["embedded credentials", "https://user:pass@example.com/path"],
    ["localhost", "http://localhost:3000/admin"],
    ["a private IP", "http://192.168.1.4/internal"],
    ["an internal name", "https://intranet/wiki"],
    ["this site itself", "https://korabeland.com/for/demo?x=1"],
  ])("drops %s", (_name, ref) => {
    expect(sanitizeReferrer(ref, host)).toBe("");
  });
});
