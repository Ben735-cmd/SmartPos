import { supabase } from "./supabase";

export type StaffMember = { user_id: string; name: string; email: string; role: string; joined: boolean };
export type Invite = { link: string; user_id: string; name: string; email: string };

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("staff-admin", { body });
  if (error) {
    // The function replies with a readable message in the body; use it when present.
    try {
      const res = (error as { context?: Response }).context;
      if (res) {
        const j = await res.json();
        if (j?.error) throw new Error(j.error);
      }
    } catch (e) {
      if (e instanceof Error && e.message && !/JSON|Unexpected/i.test(e.message)) throw e;
    }
    throw new Error("Couldn't reach the server. Staff changes need internet.");
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export const listStaff = (shopId: string) => call<{ staff: StaffMember[] }>({ action: "list", shop_id: shopId }).then((r) => r.staff);
export const inviteStaff = (shopId: string, name: string, email: string) =>
  call<Invite>({ action: "invite", shop_id: shopId, name, email, redirect_to: window.location.origin });
export const removeStaff = (shopId: string, userId: string) => call<{ ok: true }>({ action: "remove", shop_id: shopId, user_id: userId });
