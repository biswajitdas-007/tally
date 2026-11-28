import { describe, expect, it } from "vitest";
import { resendOutcome } from "./invites";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("resendOutcome", () => {
  it("confirms a sent invite", async () => {
    expect(await resendOutcome(json({ sent: true }))).toEqual({ message: "Invite resent", tone: "success" });
  });

  it("says when email isn't configured", async () => {
    expect((await resendOutcome(json({ sent: false }))).tone).toBe("info");
  });

  it("stays neutral when a success can't be read", async () => {
    expect(await resendOutcome(new Response("not json", { status: 200 }))).toEqual({ message: "Resend requested", tone: "info" });
    expect((await resendOutcome(json({}))).message).toBe("Resend requested");
  });

  it("reports failures and a lapsed session", async () => {
    expect((await resendOutcome(json({ error: "nope" }, 500))).tone).toBe("error");
    expect((await resendOutcome(null)).message).toMatch(/sign in again/);
  });
});
