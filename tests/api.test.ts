import { afterEach, describe, expect, it, vi } from "vitest";
import handler from "../api/analyze";

async function call(body: unknown, method = "POST", ip = "1") {
  let out = "";
  const res = { statusCode: 0, setHeader() {}, end(s: string) { out = s; } };
  await handler({ method, body, headers: { "x-forwarded-for": ip } } as never, res as never);
  return { status: res.statusCode, body: JSON.parse(out) };
}

const reply = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("/api/analyze", () => {
  it("rejects bad input", async () => {
    expect((await call({}, "GET", "a")).status).toBe(405);
    expect((await call({}, "POST", "b")).status).toBe(400);
    expect((await call({ text: "x".repeat(8001) }, "POST", "c")).status).toBe(413);
  });
  it("parses raw stream JSON body when req.body is undefined", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    const items = [{ category: "deliverable", label: "confirmed", quote: "website" }];
    vi.stubGlobal("fetch", async () => reply(JSON.stringify({ items })));
    async function* stream() { yield Buffer.from(JSON.stringify({ text: "a website" })); }
    const req = Object.assign(stream(), { method: "POST", headers: { "x-forwarded-for": "stream-ip" } });
    let out = "";
    const res = { statusCode: 0, setHeader() {}, end(s: string) { out = s; } };
    await handler(req as never, res as never);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(out)).toEqual({ items });
  });
  it("says so when no key is set, so the app falls back", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await call({ text: "hi" }, "POST", "d")).status).toBe(503);
  });
  it("returns valid AI items and rejects malformed output", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    const items = [{ category: "deliverable", label: "confirmed", quote: "website" }];
    vi.stubGlobal("fetch", async () => reply(JSON.stringify({ items })));
    expect(await call({ text: "a website" }, "POST", "e")).toEqual({ status: 200, body: { items } });
    vi.stubGlobal("fetch", async () => reply("not json"));
    expect((await call({ text: "a website" }, "POST", "f")).status).toBe(502);
  });
  it("rate limits one address", async () => {
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await call({}, "POST", "g")).status;
    expect(last).toBe(429);
  });
});
