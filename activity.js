import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = "https://bobiklnuhzqvykpizenf.supabase.co";
const SUPABASE_KEY = "sb_publishable_4A44AIVOWeXX1qh0uwjDUA_bGCD915y";
const client = createClient(SUPABASE_URL, SUPABASE_KEY);
const STORAGE_KEY = "vc_activity_session_v1";
let sessionId;
try {
  sessionId = localStorage.getItem(STORAGE_KEY);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, sessionId);
  }
} catch (_) {
  sessionId = crypto.randomUUID();
}
const pagePath = () => (location.pathname || "/").slice(0, 300);
const cleanTitle = value => String(value || "").replace(/\s+/g, " ").trim().slice(0, 160);
window.__vcTrack = (eventType, productTitle = null) => {
  client.from("site_activity").insert({
    session_id: sessionId,
    event_type: eventType,
    page_path: pagePath(),
    product_title: productTitle ? cleanTitle(productTitle) : null
  }).then(({ error }) => {
    if (error) console.debug("Activity tracking unavailable:", error.message);
  });
};
window.__vcTrack("page_view");
document.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  const control = target?.closest("button,a,[role='button']");
  if (!control) return;
  if (control.matches("[data-index]")) {
    const title = cleanTitle(control.closest(".card")?.querySelector("h2")?.textContent);
    window.__vcTrack("product_view", title);
    window.__vcTrack("payment_click", title);
  } else if (control.id === "upiPay") {
    window.__vcTrack("payment_click", cleanTitle(document.getElementById("payTitle")?.textContent));
  }
}, true);
const presence = client.channel("site-online", { config: { presence: { key: sessionId } } });
presence.subscribe(status => {
  if (status === "SUBSCRIBED") presence.track({ online_at: new Date().toISOString() });
});
window.addEventListener("pagehide", () => {
  presence.untrack();
  client.removeChannel(presence);
});
