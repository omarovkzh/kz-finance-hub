import { describe, expect, it } from "vitest";
import { buildFeedbackHref, isPlausibleEmail, type FeedbackLinkInput } from "./feedback";

const ISSUES = "https://github.com/example/repo/issues/new";

const base: FeedbackLinkInput = {
  email: "feedback@example.org",
  fallbackUrl: ISSUES,
  subject: "KZ Finance Hub: ошибка или идея",
  intro: "Опишите ошибку или идею.",
  labels: { tool: "Раздел", language: "Язык", rulesYear: "Год правил" },
  context: { tool: "salary", language: "ru", rulesYear: 2026 },
};

/** Splits "scheme:path?query" and decodes the subject/body parameters. */
function decode(href: string) {
  const [head, query = ""] = href.split("?");
  const params = Object.fromEntries(
    query.split("&").map((pair) => {
      const [key = "", value = ""] = pair.split("=");
      return [key, decodeURIComponent(value)];
    }),
  );
  return { head, params };
}

describe("buildFeedbackHref with an email address", () => {
  const { head, params } = decode(buildFeedbackHref(base));

  it("builds a mailto link", () => {
    expect(head).toBe("mailto:feedback@example.org");
  });

  it("puts the localized subject in the subject", () => {
    expect(params["subject"]).toBe("KZ Finance Hub: ошибка или идея");
  });

  it("contains the intro and exactly the three context lines, nothing else", () => {
    expect(params["body"]).toBe(
      "Опишите ошибку или идею.\n\nРаздел: salary\nЯзык: ru\nГод правил: 2026",
    );
  });
});

describe("buildFeedbackHref context", () => {
  it("omits the tool and the rules year when they are not given (footer link)", () => {
    const { params } = decode(buildFeedbackHref({ ...base, context: { language: "kk" } }));
    expect(params["body"]).toBe("Опишите ошибку или идею.\n\nЯзык: kk");
  });

  it("only ever carries tool, language and rules year: extra keys are ignored", () => {
    // The input type forbids extra keys at compile time; this proves it at runtime too, so a
    // profile object passed through a cast cannot leak into the link.
    const sneaky = {
      ...base,
      context: { language: "ru", income: 500000, city: "Almaty" },
    } as unknown as FeedbackLinkInput;
    const href = buildFeedbackHref(sneaky);
    expect(decodeURIComponent(href)).not.toContain("500000");
    expect(decodeURIComponent(href)).not.toContain("Almaty");
  });
});

describe("buildFeedbackHref encoding", () => {
  it("never leaves raw spaces or line breaks in the URL", () => {
    const href = buildFeedbackHref(base);
    expect(href).not.toMatch(/[\s\n\r]/);
    expect(href).toContain("%0A");
  });

  it("round-trips special characters in the subject", () => {
    const subject = 'A&B=C? "quoted" #hash 100%';
    const { params } = decode(buildFeedbackHref({ ...base, subject }));
    expect(params["subject"]).toBe(subject);
  });
});

describe("buildFeedbackHref fallback", () => {
  it("uses the public issue tracker when no email is configured", () => {
    const href = buildFeedbackHref({ ...base, email: undefined });
    const { head, params } = decode(href);
    expect(head).toBe(ISSUES);
    expect(params["title"]).toBe(base.subject);
    expect(params["body"]).toContain("Раздел: salary");
  });

  it.each([
    ["empty", ""],
    ["spaces", "  "],
    ["no at sign", "feedback.example.org"],
    ["no domain dot", "feedback@example"],
    ["contains a space", "feed back@example.org"],
    ["header injection through ?", "a@b.org?cc=evil@x.org"],
    ["header injection through a comma", "a@b.org,evil@x.org"],
    ["header injection through a newline", "a@b.org\nbcc:evil@x.org"],
  ])("ignores an invalid email (%s)", (_name, email) => {
    expect(buildFeedbackHref({ ...base, email }).startsWith(ISSUES)).toBe(true);
  });
});

describe("isPlausibleEmail", () => {
  it.each(["a@b.co", "first.last+tag@sub.example.org"])("accepts %s", (email) => {
    expect(isPlausibleEmail(email)).toBe(true);
  });
  it.each(["", "a", "a@b", "@b.co", "a@.co", "a b@c.co"])("rejects %j", (email) => {
    expect(isPlausibleEmail(email)).toBe(false);
  });
});
