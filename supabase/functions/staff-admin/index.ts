// SmartPOS staff management. Only the shop owner can call it.
// Invites are links the owner shares (for example on WhatsApp), so no email sending needs to be set up.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MAX_STAFF = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: u } = await asUser.auth.getUser();
  if (!u?.user) return json({ error: "Please sign in again." }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const action = String(body.action ?? "");
  const shopId = String(body.shop_id ?? "");

  // Only the owner may manage staff.
  const { data: shop } = await admin.from("shops").select("id, owner_id").eq("id", shopId).maybeSingle();
  if (!shop || shop.owner_id !== u.user.id) return json({ error: "Only the shop owner can manage staff." }, 403);

  if (action === "list") {
    const { data, error } = await admin
      .from("shop_members")
      .select("user_id, name, email, role, created_at")
      .eq("shop_id", shopId)
      .order("created_at");
    if (error) return json({ error: "Couldn't load staff." }, 500);
    // "Joined" means they have signed in at least once and chosen a password.
    const out = [];
    for (const m of data ?? []) {
      const { data: au } = await admin.auth.admin.getUserById(m.user_id);
      out.push({ ...m, joined: au?.user?.user_metadata?.needs_password === false });
    }
    return json({ staff: out });
  }

  if (action === "invite") {
    const name = String(body.name ?? "").trim().slice(0, 60);
    const email = String(body.email ?? "").trim().toLowerCase();
    const redirectTo = String(body.redirect_to ?? "");
    if (!name) return json({ error: "Enter the staff member's name." }, 400);
    if (!EMAIL.test(email)) return json({ error: "Enter a valid email address." }, 400);

    const { data: members } = await admin.from("shop_members").select("user_id, email").eq("shop_id", shopId);
    const existing = (members ?? []).find((m) => m.email === email);
    if (!existing && (members ?? []).length >= MAX_STAFF) return json({ error: `You can add up to ${MAX_STAFF} staff.` }, 400);

    const meta = { needs_password: true, staff_shop: shopId, staff_name: name };

    if (existing) {
      // Already invited: make a fresh link for the same person.
      await admin.from("shop_members").update({ name }).eq("shop_id", shopId).eq("user_id", existing.user_id);
      const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo } });
      if (error || !data?.properties?.action_link) return json({ error: "Couldn't make a new link. Try again." }, 500);
      return json({ link: data.properties.action_link, user_id: existing.user_id, name, email });
    }

    const { data, error } = await admin.auth.admin.generateLink({ type: "invite", email, options: { redirectTo, data: meta } });
    if (error || !data?.user || !data?.properties?.action_link) {
      if (/already|registered|exists/i.test(error?.message ?? "")) {
        return json({ error: "That email already has a SmartPOS account. Use a different email for this staff member." }, 400);
      }
      return json({ error: "Couldn't create the invite. Check the email address and try again." }, 500);
    }
    const { error: insErr } = await admin
      .from("shop_members")
      .insert({ shop_id: shopId, user_id: data.user.id, name, email, role: "cashier" });
    if (insErr) {
      await admin.auth.admin.deleteUser(data.user.id);
      return json({ error: "Couldn't save the staff member." }, 500);
    }
    return json({ link: data.properties.action_link, user_id: data.user.id, name, email });
  }

  if (action === "remove") {
    const userId = String(body.user_id ?? "");
    const { data: m } = await admin.from("shop_members").select("user_id").eq("shop_id", shopId).eq("user_id", userId).maybeSingle();
    if (!m) return json({ error: "Staff member not found." }, 404);
    await admin.from("shop_members").delete().eq("shop_id", shopId).eq("user_id", userId);
    // Delete the login too, but only if it was created by an invite to this shop.
    const { data: au } = await admin.auth.admin.getUserById(userId);
    if (au?.user?.user_metadata?.staff_shop === shopId) await admin.auth.admin.deleteUser(userId);
    return json({ ok: true });
  }

  return json({ error: "Unknown action." }, 400);
});
