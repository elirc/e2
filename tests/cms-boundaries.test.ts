import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as listRoute, POST } from "@/app/api/[uid]/route";
import { GET as itemRoute, PUT } from "@/app/api/[uid]/[id]/route";
import { demoContentTypes, demoCredentials } from "@/lib/cms/demo-data";
import { applyEntryQuery, coerceFieldValue } from "@/lib/cms/query";
import { validateEntryValues } from "@/lib/cms/entry-validation";
import { archiveEntry, authenticateLocalUser, createEntry, getStoreSnapshot, issueApiToken, listEntries, publishEntry, updateEntry } from "@/lib/cms/store";
import { cmsMeta, resolveActor, SESSION_COOKIE } from "@/lib/server/cms-api";
import { env } from "@/lib/config/env";

const article = demoContentTypes.find((type) => type.uid === "api::article.article")!;
const store = getStoreSnapshot();
const baseline = structuredClone(store);
const values = { title: "New article", slug: "new-article", body: "Body", featured: false, seo: { nested: [1] } };
const context = { params: Promise.resolve({ uid: article.uid }) };
const detail = (id: string) => ({ params: Promise.resolve({ uid: article.uid, id }) });
const token = (scopes: ("read" | "write" | "manage")[]) => issueApiToken({ name: "test", label: "test", scopes, expiresAt: null }).token;
const request = (suffix = "", headers = {}) => new NextRequest("http://localhost/api/article" + suffix, { headers });
beforeEach(() => {
  Object.assign(store, structuredClone(baseline));
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("ok")));
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("CMS HTTP publication and identity boundaries", () => {
  it.each([{}, { "x-demo-role": "admin" }, { authorization: "Bearer invalid" }])("ignores unauthorized preview and filters counts before paging: %j", async (headers) => {
    const response = await listRoute(request("?publicationState=preview&pageSize=1", headers), context);
    const payload = await response.json();
    const published = store.entries.filter((x) => x.contentTypeUid === article.uid && x.status === "published");
    expect(response.status).toBe(200);
    expect(payload.data).toHaveLength(1);
    expect(payload.meta.total).toBe(published.length);
    expect(payload.data[0].status).toBe("published");
  });
  it("allows authenticated read-token and session preview, but never deleted entries", async () => {
    const published = store.entries.find((x) => x.id === "entry_article_launch_en")!;
    published.status = "deleted";
    for (const headers of [{ authorization: `Bearer ${token(["read"])}` }, { cookie: `${SESSION_COOKIE}=${authenticateLocalUser(demoCredentials.admin.email, demoCredentials.admin.password)!.token}` }]) {
      const response = await listRoute(request("?publicationState=preview", headers), context);
      const payload = await response.json();
      expect(payload.data.some((x: { id: string }) => x.id === "entry_article_launch_fr")).toBe(true);
      expect(payload.data.some((x: { id: string }) => x.id === published.id)).toBe(false);
      expect((await itemRoute(request("", headers), detail("entry_article_launch_fr"))).status).toBe(200);
      expect((await itemRoute(request("", headers), detail(published.id))).status).toBe(404);
    }
  });
  it("denies a write-only token preview and public draft/archived detail", async () => {
    const draft = store.entries.find((x) => x.id === "entry_article_launch_fr")!;
    for (const status of ["draft", "archived"] as const) {
      draft.status = status;
      expect((await itemRoute(request(), detail(draft.id))).status).toBe(404);
      expect((await itemRoute(request("", { authorization: `Bearer ${token(["write"])}` }), detail(draft.id))).status).toBe(404);
    }
  });
  it("disables forged roles by default and does not expose credentials in metadata", () => {
    expect(env.demoRoleAuthEnabled).toBe(false);
    expect(resolveActor(request("", { "x-demo-role": "admin" }))).toBeNull();
    expect(JSON.stringify(cmsMeta())).not.toContain(demoCredentials.admin.password);
    expect(JSON.stringify(cmsMeta())).not.toContain(demoCredentials.apiToken);
  });
  it("exercises authorized create, partial update and rejected write through actual routes", async () => {
    const bearer = token(["write"]);
    const write = (method: string, body: unknown) => new NextRequest("http://localhost/api/article", { method, headers: { authorization: `Bearer ${bearer}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    const created = await POST(write("POST", { values }), context);
    expect(created.status).toBe(201);
    const id = (await created.json()).data.id;
    expect((await PUT(write("PUT", { values: { title: "Updated" } }), detail(id))).status).toBe(200);
    expect(store.entries.find((x) => x.id === id)?.values.body).toBe("Body");
    const before = structuredClone(store);
    expect((await PUT(write("PUT", { values: { title: 123 } }), detail(id))).status).toBe(400);
    expect(store).toEqual(before);
  });
});

describe("CMS validation before mutation", () => {
  it.each([null, [], "bad", { ...values, title: 2 }, { ...values, title: " " }, { ...values, featured: "no" }, { ...values, featured: 0 }, { ...values, seo: "{" }, { ...values, unexpected: true }])("rejects malformed values and preserves all state: %j", async (input) => {
    const before = structuredClone(store);
    expect(await createEntry(article.uid, input as never, "Test")).toHaveProperty("error");
    expect(store).toEqual(before);
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["unknown", 1, null])("rejects invalid locales: %j", async (locale) => {
    const before = structuredClone(store);
    expect(await createEntry(article.uid, values, "Test", locale as never)).toHaveProperty("error");
    expect(store).toEqual(before);
  });
  it("preserves defaults, explicit null, false, zero, JSON strings and detached values", async () => {
    const schema = { ...article, fields: [
      { id: "f", name: "flag", displayName: "Flag", type: "boolean" as const, defaultValue: true },
      { id: "n", name: "number", displayName: "Number", type: "number" as const, required: true },
      { id: "j", name: "json", displayName: "JSON", type: "json" as const },
    ] };
    expect(validateEntryValues(schema, { number: "0", flag: "false", json: '"string"' })).toEqual({ errors: [], values: { number: 0, flag: false, json: "string" } });
    expect(validateEntryValues(schema, { number: 0 }).values.flag).toBe(true);
    expect(validateEntryValues(schema, { number: 0, flag: null }).values.flag).toBeNull();
    expect(validateEntryValues(schema, { number: null }).errors).not.toHaveLength(0);
    const input = structuredClone(values);
    const result = await createEntry(article.uid, input, "Test");
    expect(result).toHaveProperty("data");
    input.seo.nested.push(2);
    expect(result.data?.values.seo).toEqual({ nested: [1] });
  });
  it.each([true, false, [], {}, Infinity, NaN, " ", "Infinity"])("rejects non-number coercion: %j", (value) => {
    expect(() => coerceFieldValue(value, "number")).toThrow();
  });
  it("prevents invalid partial edits, publication after a schema change and terminal resurrection", async () => {
    const result = await createEntry(article.uid, values, "Test");
    const entry = result.data!;
    const before = structuredClone(store);
    expect(await updateEntry(article.uid, entry.id, [] as never, "Test")).toHaveProperty("error");
    expect(store).toEqual(before);
    const type = store.contentTypes.find((x) => x.uid === article.uid)!;
    type.fields.push({ id: "new", name: "required", displayName: "New", type: "text", required: true });
    const changedSchema = structuredClone(store);
    expect(await publishEntry(article.uid, entry.id, "Test")).toHaveProperty("error");
    expect(store).toEqual(changedSchema);
    type.fields.pop();
    expect((await publishEntry(article.uid, entry.id, "Test"))).toHaveProperty("status", "published");
    const published = structuredClone(store);
    await publishEntry(article.uid, entry.id, "Test");
    expect(store).toEqual(published);
    archiveEntry(article.uid, entry.id, "Test");
    const archived = structuredClone(store);
    expect(await publishEntry(article.uid, entry.id, "Test")).toHaveProperty("error");
    expect(await updateEntry(article.uid, entry.id, { title: "No" }, "Test")).toHaveProperty("error");
    expect(store).toEqual(archived);
  });
});

describe("CMS list query contracts", () => {
  it.each(["page=NaN&pageSize=NaN", "page=-1&pageSize=0", "page=Infinity&pageSize=-2"])("normalizes unsafe page input: %s", (query) => {
    const result = listEntries(article.uid, new URLSearchParams(query))!;
    expect(result.meta.page).toBe(1); expect(result.meta.pageSize).toBe(20);
    expect(result.data.length).toBeGreaterThan(0);
  });
  it("bounds page size and sorts actual numeric values with an ID tie break", () => {
    const base = store.entries.find((x) => x.contentTypeUid === article.uid)!;
    const records = [10, 2, 2].map((version, n) => ({ ...base, id: ["c", "b", "a"][n], version, status: "published" as const }));
    const result = applyEntryQuery(records, article, new URLSearchParams("pageSize=99999&sort=version:asc"));
    expect(result.meta.pageSize).toBe(100);
    expect(result.data.map((x) => x.id)).toEqual(["a", "b", "c"]);
  });
  it("returns detached nested query DTOs", () => {
    const source = store.entries.find((x) => x.id === "entry_article_launch_en")!;
    source.values.seo = { nested: [1] };
    const result = listEntries(article.uid, new URLSearchParams())!;
    const dto = result.data.find((x) => x.id === source.id)!;
    (dto.attributes.seo as { nested: number[] }).nested.push(2);
    expect(source.values.seo).toEqual({ nested: [1] });
  });
});
