// Runs against the local Supabase stack: npm run db:reset, then npm test.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
try {
  process.loadEnvFile(".env.local");
} catch {
  /* use the environment */
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  secret = process.env.SUPABASE_SECRET_KEY ?? "";
const local = /127\.0\.0\.1|localhost/.test(url),
  o = { auth: { persistSession: false } };
describe.skipIf(!local)("who can do what", () => {
  let anon: SupabaseClient,
    admin: SupabaseClient,
    owner: SupabaseClient,
    visitor: SupabaseClient,
    root: SupabaseClient,
    mine: string,
    notMine: string,
    visitorId: string,
    ownerId: string;
  const as = async (e: string) => {
    const c = createClient(url, key, o),
      { error } = await c.auth.signInWithPassword({ email: `${e}@example.test`, password: "local-test-only-1" });
    if (error) throw error;
    return c;
  };
  beforeAll(async () => {
    anon = createClient(url, key, o);
    root = createClient(url, secret, o);
    [admin, owner, visitor] = await Promise.all(["admin", "owner", "visitor"].map(as));
    mine = (await root.from("businesses").select("id").eq("slug", "basas-mexican-grill").single()).data!.id;
    notMine = (await root.from("businesses").select("id").eq("slug", "abuelos-mexican-restaurant").single()).data!.id;
    visitorId = (await visitor.auth.getUser()).data.user!.id;
    ownerId = (await owner.auth.getUser()).data.user!.id;
  });
  it("guests read published content only", async () => {
    expect((await anon.from("businesses").select("id", { count: "exact", head: true })).count).toBeGreaterThan(1000);
    for (const t of [
      "profiles",
      "user_roles",
      "business_claims",
      "submissions",
      "inquiries",
      "analytics_sessions",
      "analytics_events",
      "search_logs",
      "activity_logs",
      "import_history",
      "notifications",
      "favorites",
      "business_owners",
      "review_history",
      "media",
    ])
      expect((await anon.from(t).select("*").limit(1)).data ?? [], t).toEqual([]);
    expect((await anon.from("businesses").insert({ name: "Nope", slug: "nope" })).error).toBeTruthy();
  });
  it("guests and visitors cannot run admin functions", async () => {
    for (const c of [anon, visitor, owner]) {
      expect((await c.rpc("admin_overview")).error).toBeTruthy();
      expect((await c.rpc("analytics_report", { d_from: "2026-01-01", d_to: "2026-01-02" })).error).toBeTruthy();
      expect((await c.rpc("merge_businesses", { keep: mine, dup: notMine })).error).toBeTruthy();
      expect((await c.rpc("set_owner", { biz: notMine, usr: visitorId, assign: true })).error).toBeTruthy();
      expect((await c.rpc("track", { s: {}, evs: [] })).error).toBeTruthy();
    }
  });
  it("nobody can give themselves a role or lift a suspension", async () => {
    expect((await visitor.from("user_roles").insert({ user_id: visitorId, role: "admin" })).error).toBeTruthy();
    await visitor.from("profiles").update({ status: "suspended" }).eq("id", visitorId);
    expect((await visitor.from("profiles").select("status").eq("id", visitorId).single()).data!.status).toBe("active");
  });
  it("owners change only their own listing", async () => {
    expect(
      (await owner.from("businesses").update({ parking: "Free lot" }).eq("id", mine).select("id")).data,
    ).toHaveLength(1);
    expect(
      (await owner.from("businesses").update({ parking: "Hacked" }).eq("id", notMine).select("id")).data,
    ).toHaveLength(0);
    expect((await owner.from("business_services").insert({ business_id: notMine, name: "Hacked" })).error).toBeTruthy();
    const l = (await root.from("business_locations").select("id").eq("business_id", notMine).limit(1).single()).data!
      .id;
    expect((await owner.from("business_hours").insert({ location_id: l, day: 1, is_closed: true })).error).toBeTruthy();
    expect(
      (await owner.rpc("owner_report", { biz: notMine, d_from: "2026-12-01", d_to: "2026-12-02" })).error,
    ).toBeTruthy();
    expect((await owner.rpc("owner_report", { biz: mine, d_from: "2026-12-01", d_to: "2026-12-02" })).error).toBeNull();
  });
  it("owners cannot change protected details directly", async () => {
    for (const x of [
      { name: "New Name" },
      { phone: "(281) 555-0100" },
      { verified: true },
      { featured: true },
      { status: "archived" },
      { claimed: false },
    ])
      expect((await owner.from("businesses").update(x).eq("id", mine)).error, JSON.stringify(x)).toBeTruthy();
  });
  it("submissions always start as pending", async () => {
    const id = crypto.randomUUID();
    expect(
      (
        await visitor.from("businesses").insert({
          id,
          name: "Pending Test Co",
          slug: "pending-test-co",
          status: "published",
          verified: true,
          featured: true,
          submitted_by: visitorId,
        })
      ).error,
    ).toBeNull();
    expect((await root.from("businesses").select("status,verified,featured").eq("id", id).single()).data).toEqual({
      status: "pending",
      verified: false,
      featured: false,
    });
    expect((await anon.from("businesses").select("id").eq("id", id)).data).toEqual([]);
    expect(
      (
        await visitor
          .from("events")
          .insert({ title: "T", slug: "t-pending", status: "published", submitted_by: visitorId })
      ).error,
    ).toBeNull();
    expect((await root.from("events").select("status").eq("slug", "t-pending").single()).data!.status).toBe("pending");
    await root.from("events").delete().eq("slug", "t-pending");
    await root.from("businesses").delete().eq("id", id);
  });
  it("reviews: pending first, owners cannot review themselves, ratings count approved ones only", async () => {
    expect(
      (
        await owner.from("reviews").insert({
          business_id: mine,
          user_id: ownerId,
          author_name: "x",
          rating: 5,
          body: "Reviewing my own business here",
        })
      ).error,
    ).toBeTruthy();
    const { data, error } = await visitor
      .from("reviews")
      .insert({
        business_id: notMine,
        user_id: visitorId,
        author_name: "V",
        rating: 2,
        body: "A test review that is long enough.",
        status: "approved",
      })
      .select("id,status")
      .single();
    expect(error).toBeNull();
    expect(data!.status).toBe("pending");
    const r = async () =>
      (await root.from("businesses").select("rating_avg,rating_count").eq("id", notMine).single()).data;
    expect(await r()).toMatchObject({ rating_count: 0 });
    expect((await admin.from("reviews").update({ status: "approved" }).eq("id", data!.id)).error).toBeNull();
    expect(await r()).toMatchObject({ rating_count: 1, rating_avg: 2 });
    await visitor.from("reviews").update({ body: "I changed this review after approval." }).eq("id", data!.id);
    expect(await r()).toMatchObject({ rating_count: 0 });
    expect((await admin.from("review_history").select("id").eq("review_id", data!.id)).data!.length).toBeGreaterThan(1);
    await visitor.from("reviews").delete().eq("id", data!.id);
  });
  it("claims: private evidence, admin approval, then control", async () => {
    const path = `${visitorId}/proof.pdf`;
    expect(
      (
        await visitor.storage
          .from("claims")
          .upload(path, new Blob(["%PDF-1.4 test"], { type: "application/pdf" }), { upsert: false })
      ).error,
    ).toBeNull();
    expect((await owner.storage.from("claims").download(path)).error).toBeTruthy();
    expect((await anon.storage.from("claims").download(path)).error).toBeTruthy();
    expect((await admin.storage.from("claims").createSignedUrl(path, 60)).data?.signedUrl).toBeTruthy();
    expect(
      (await visitor.storage.from("claims").upload(`${ownerId}/x.pdf`, new Blob(["x"], { type: "application/pdf" })))
        .error,
    ).toBeTruthy();
    const { data } = await visitor
      .from("business_claims")
      .insert({ business_id: notMine, user_id: visitorId, contact_name: "V", evidence_paths: [path] })
      .select("id")
      .single();
    await visitor.from("business_claims").update({ status: "approved" }).eq("id", data!.id);
    expect((await root.from("business_claims").select("status").eq("id", data!.id).single()).data!.status).toBe(
      "pending",
    );
    expect((await owner.from("business_claims").select("id").eq("id", data!.id)).data).toEqual([]);
    expect((await admin.rpc("decide_claim", { claim: data!.id, decision: "approved" })).error).toBeNull();
    expect(
      (await visitor.from("businesses").update({ parking: "Street" }).eq("id", notMine).select("claimed")).data,
    ).toEqual([{ claimed: true }]);
    expect(
      (await visitor.from("notifications").select("title").eq("title", "Your claim was approved")).data!.length,
    ).toBeGreaterThan(0);
    await admin.rpc("set_owner", { biz: notMine, usr: visitorId, assign: false });
    await root.from("business_claims").delete().eq("id", data!.id);
    await root.storage.from("claims").remove([path]);
    expect((await visitor.from("businesses").update({ parking: "No" }).eq("id", notMine).select("id")).data).toEqual(
      [],
    );
    await root.from("user_roles").delete().match({ user_id: visitorId, role: "business_owner" });
  });
  it("change requests apply only when approved", async () => {
    const { data } = await owner
      .from("submissions")
      .insert({ kind: "business_change", user_id: ownerId, business_id: mine, payload: { phone: "(281) 555-0177" } })
      .select("id")
      .single();
    expect(
      (
        await visitor
          .from("submissions")
          .insert({ kind: "business_change", user_id: visitorId, business_id: mine, payload: {} })
      ).error,
    ).toBeTruthy();
    expect((await owner.rpc("apply_change_request", { sub: data!.id, approve: true })).error).toBeTruthy();
    const was = (await root.from("businesses").select("phone").eq("id", mine).single()).data!.phone;
    expect((await admin.rpc("apply_change_request", { sub: data!.id, approve: true })).error).toBeNull();
    expect((await root.from("businesses").select("phone").eq("id", mine).single()).data!.phone).toBe("(281) 555-0177");
    await root.from("businesses").update({ phone: was }).eq("id", mine);
  });
  it("suspended accounts cannot post", async () => {
    await root.from("profiles").update({ status: "suspended" }).eq("id", visitorId);
    expect(
      (await visitor.from("favorites").insert({ user_id: visitorId, item_type: "business", item_id: mine })).error,
    ).toBeTruthy();
    await root.from("profiles").update({ status: "active" }).eq("id", visitorId);
    expect(
      (await visitor.from("favorites").insert({ user_id: visitorId, item_type: "business", item_id: mine })).error,
    ).toBeNull();
    expect((await owner.from("favorites").select("id")).data).toEqual([]);
    await visitor.from("favorites").delete().eq("user_id", visitorId);
  });
  it("admin work is logged, slugs redirect, and merges keep history", async () => {
    const [a, b] = [crypto.randomUUID(), crypto.randomUUID()];
    await admin.from("businesses").insert([
      { id: a, name: "Merge Keep", slug: "merge-keep", status: "published" },
      { id: b, name: "Merge Dup", slug: "merge-dup", status: "published", phone: "(281) 555-0101" },
    ]);
    await root.from("reviews").insert({
      business_id: b,
      user_id: visitorId,
      author_name: "V",
      rating: 4,
      body: "Review on the duplicate listing.",
      status: "approved",
    });
    await admin.from("businesses").update({ slug: "merge-keep-2" }).eq("id", a);
    expect(
      (await anon.from("redirects").select("to_path").eq("from_path", "/business/merge-keep/").single()).data!.to_path,
    ).toBe("/business/merge-keep-2/");
    expect((await admin.rpc("merge_businesses", { keep: a, dup: b })).error).toBeNull();
    expect((await root.from("businesses").select("phone,rating_count").eq("id", a).single()).data).toEqual({
      phone: "(281) 555-0101",
      rating_count: 1,
    });
    expect((await root.from("businesses").select("id").eq("id", b)).data).toEqual([]);
    expect((await admin.from("activity_logs").select("id").eq("entity_id", a)).data!.length).toBeGreaterThan(1);
    await root.from("businesses").delete().eq("id", a);
    await root.from("redirects").delete().like("from_path", "/business/merge-%");
  });
  it("search tolerates typos and filters by distance", async () => {
    const s = async (a: object) => (await anon.rpc("search_listings", a)).data;
    expect((await s({ q: "starbuks" })).rows[0].name).toBe("Starbucks");
    expect((await s({ q: "zzqqxx" })).total).toBe(0);
    const d = await s({ lat: 29.7858, lng: -95.8245, radius_mi: 1, sort: "distance" });
    expect(d.rows.every((x: { miles: number }) => x.miles <= 1)).toBe(true);
    expect(
      (await s({ zip: "77493", cat: "churches" })).rows.every((x: { zip_code: string }) => x.zip_code === "77493"),
    ).toBe(true);
  });
  it("only the super administrator adds or removes administrators", async () => {
    const id = (await root.from("profiles").select("id").eq("email", "other@example.test").single()).data!.id,
      boss = (await admin.auth.getUser()).data.user!.id;
    expect((await admin.from("user_roles").upsert({ user_id: id, role: "admin" })).error).toBeNull();
    const plain = await as("other");
    expect((await plain.from("businesses").select("id").limit(1)).error).toBeNull();
    expect((await plain.from("user_roles").insert({ user_id: visitorId, role: "admin" })).error?.code).toBe("42501");
    expect((await plain.from("user_roles").insert({ user_id: id, role: "super_admin" })).error?.code).toBe("42501");
    expect((await plain.from("user_roles").delete().match({ user_id: boss, role: "admin" })).error?.code).toBe("42501");
    expect((await plain.from("profiles").update({ status: "suspended" }).eq("id", boss)).error?.code).toBe("42501");
    expect((await admin.from("user_roles").insert({ user_id: visitorId, role: "super_admin" })).error?.code).toBe(
      "42501",
    );
    expect((await admin.from("user_roles").delete().match({ user_id: id, role: "admin" })).error).toBeNull();
    expect((await root.from("user_roles").select("role").eq("user_id", id).eq("role", "admin")).data).toEqual([]);
  });
  it("newsletter addresses are private", async () => {
    await root.from("newsletter_subscribers").upsert({ email: "secret@example.test" }, { onConflict: "email" });
    for (const c of [anon, owner, visitor]) {
      expect((await c.from("newsletter_subscribers").select("email")).data ?? []).toEqual([]);
      expect((await c.from("newsletter_subscribers").insert({ email: "x@example.test" })).error).not.toBeNull();
      expect((await c.rpc("newsletter_queue", { issue: crypto.randomUUID() })).data ?? []).toEqual([]);
    }
    expect(
      (await admin.from("newsletter_subscribers").select("email").eq("email", "secret@example.test")).data,
    ).toHaveLength(1);
    await root.from("newsletter_subscribers").delete().eq("email", "secret@example.test");
  });
  it("reviews go live at once only when approval is off, and never with a link", async () => {
    const { data: rules } = await root.from("website_settings").select("value").eq("key", "rules").single(),
      { data: b } = await root.from("businesses").select("id").eq("status", "published").order("slug").range(40, 42),
      write = async (i: number, body: string) =>
        (
          await visitor
            .from("reviews")
            .insert({
              business_id: b![i].id,
              user_id: visitorId,
              author_name: "V",
              rating: 5,
              title: "Good",
              body,
              status: "approved",
            })
            .select("status")
            .single()
        ).data?.status;
    expect(await write(0, "A long enough review of this place.")).toBe("pending");
    expect(
      (await visitor.from("website_settings").update({ value: {} }).eq("key", "rules").select("key")).data ?? [],
    ).toEqual([]);
    await root
      .from("website_settings")
      .update({ value: { ...rules!.value, review_approval: false } })
      .eq("key", "rules");
    expect(await write(1, "A long enough review of this place.")).toBe("approved");
    expect(await write(2, "Buy cheap things at www.example.com today.")).toBe("pending");
    await root.from("website_settings").update({ value: rules!.value }).eq("key", "rules");
    await root
      .from("reviews")
      .delete()
      .eq("user_id", visitorId)
      .in(
        "business_id",
        b!.map((x) => x.id),
      );
  });
  it("only administrators give badges, and notes stay private", async () => {
    for (const c of [anon, visitor, owner]) {
      expect((await c.rpc("give_badge", { biz: mine, kind: "editors-pick" })).error).toBeTruthy();
      expect((await c.rpc("admin_badges")).error).toBeTruthy();
      expect((await c.from("business_badges").insert({ business_id: mine, badge: "editors-pick" })).error).toBeTruthy();
    }
    expect((await admin.rpc("give_badge", { biz: mine, kind: "verified", why: "Private reason" })).error).toBeNull();
    expect((await admin.rpc("give_badge", { biz: mine, kind: "made-up" })).error).toBeTruthy();
    const { data } = await anon.from("business_badges").select("badge,expires_on").eq("business_id", mine);
    expect(data).toEqual([{ badge: "verified", expires_on: null }]);
    expect((await anon.from("business_badges").select("note")).error).toBeTruthy();
    expect((await owner.from("business_badges").select("note")).error).toBeTruthy();
    expect((await anon.from("businesses").select("verified").eq("id", mine).single()).data!.verified).toBe(true);
    const id = (await admin.rpc("admin_badges")).data!.find((x: { business_id: string }) => x.business_id === mine).id;
    expect((await owner.rpc("take_badge", { award: id })).error).toBeTruthy();
    expect((await admin.rpc("take_badge", { award: id })).error).toBeNull();
    expect((await anon.from("businesses").select("verified").eq("id", mine).single()).data!.verified).toBe(false);
  });
  it("an ended session stops working at once", async () => {
    const c = await as("other");
    expect((await c.rpc("my_session")).data?.email).toBe("other@example.test");
    expect((await anon.rpc("my_session")).error).toBeTruthy();
    const token = (await c.auth.getSession()).data.session!.access_token,
      old = createClient(url, key, { ...o, global: { headers: { Authorization: `Bearer ${token}` } } });
    expect((await old.rpc("my_session")).data).toBeTruthy();
    await c.auth.signOut();
    expect((await old.rpc("my_session")).data).toBeNull();
  });
});
