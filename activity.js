/* Video Collection privacy-conscious activity tracker.
   Add <script src="/activity.js" defer></script> to the storefront index.html.
   Records page views, product views, payment-button clicks and payment-form submits.
   Does not collect names, emails, phone numbers, IP addresses or payment details.
*/
(() => {
  const SUPABASE_URL = "https://bobiklnuhzqvykpizenf.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_4A44AIVOWeXX1qh0uwjDUA_bGCD915y";
  if (!window.supabase || !window.supabase.createClient) return;
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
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
  const cleanText = value => String(value || "").replace(/\s+/g, " ").trim().slice(0, 160);
  const send = (eventType, productTitle) => {
    db.from("site_activity").insert({
      session_id: sessionId,
      event_type: eventType,
      page_path: pagePath(),
      product_title: productTitle || null
    }).then(({ error }) => {
      if (error) console.warn("Activity tracking unavailable:", error.message);
    });
  };
  const findProductTitle = element => {
    const card = element.closest("[data-product],.product-card,.product,.card,article,li") || element.parentElement;
    if (!card) return "";
    const heading = card.querySelector("h1,h2,h3,h4,[data-product-title]");
    return cleanText(heading ? heading.textContent : card.getAttribute("data-product-title"));
  };

  send("page_view");

  document.addEventListener("click", event => {
    const control = event.target.closest("button,a,[role='button']");
    if (!control) return;
    const label = cleanText((control.innerText || control.getAttribute("aria-label") || control.textContent).toLowerCase());
    const product = findProductTitle(control);
    if (/pay|payment|upi|checkout|buy now|भुगतान|खरीदें/.test(label)) {
      send("payment_click", product);
    } else if (/view|details|product|देखें|विवरण/.test(label) && product) {
      send("product_view", product);
    }
  }, true);

  document.addEventListener("submit", event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const content = cleanText(form.innerText || form.textContent).toLowerCase();
    if (/payment|pay|upi|screenshot|transaction|भुगतान/.test(content)) {
      send("payment_request_submit", findProductTitle(form));
    }
  }, true);
})();
