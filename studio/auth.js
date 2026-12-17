import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://mjuzhwgftnpinqaclxoc.supabase.co";
const SUPABASE_KEY = "sb_publishable_qZPOw-MkZumSsQ67UsCjIw_BZozFrQ1";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const style = document.createElement("style");
style.textContent = `
.vx-auth-btn,.vx-submit{background:#c5a66b;color:#171a20;border:1px solid #c5a66b;padding:11px 17px;font-weight:750;cursor:pointer;border-radius:6px;transition:transform .18s,background .18s}
.vx-auth-btn:hover,.vx-submit:hover{background:#dfc58f;transform:translateY(-1px)}
.vx-review-area{max-width:1100px;margin:64px auto;padding:clamp(20px,4vw,38px);border:1px solid #4a4233;background:linear-gradient(145deg,#1c2027,#15181e);color:#edf0f4;border-radius:12px;box-shadow:0 18px 55px #0003}
.vx-community-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;flex-wrap:wrap}
.vx-review-area h2{color:#e0c58f;font-size:clamp(23px,3vw,32px);margin:0 0 8px}
.vx-review-area p{color:#aeb7c3;line-height:1.7}
.vx-community-sub{margin:0;max-width:650px;font-size:13px}
.vx-heart-card{display:flex;align-items:center;gap:14px;padding:16px 18px;border:1px solid #514735;background:#20242c;border-radius:10px;margin:24px 0}
.vx-heart-button{display:inline-flex;align-items:center;gap:9px;border:1px solid #66543b;background:#292a2c;color:#f0dfbf;padding:11px 17px;border-radius:8px;cursor:pointer;font-weight:750;transition:all .18s}
.vx-heart-button:hover{border-color:#d2ae70;transform:translateY(-1px)}
.vx-heart-button[aria-pressed="true"]{background:#40252b;border-color:#b96b76;color:#ffb9c2}
.vx-heart-icon{font-size:21px;line-height:1}
.vx-heart-count{font-size:22px;font-weight:800;color:#e4c88e;font-variant-numeric:tabular-nums}
.vx-heart-note{font-size:11px;color:#9ca6b3}
.vx-social{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}
.vx-social button,.vx-secondary{background:#222832;color:#e9e4d8;border:1px solid #515966;padding:11px 15px;border-radius:7px;cursor:pointer;transition:border-color .18s,background .18s}
.vx-social button:hover,.vx-secondary:hover{border-color:#c5a66b;background:#2c313a}
.vx-social button:disabled,.vx-heart-button:disabled{opacity:.55;cursor:wait}
.vx-review-form{display:grid;gap:13px;max-width:650px;margin-top:25px;padding:20px;border:1px solid #353d48;border-radius:10px;background:#191d24}
.vx-review-form label{display:grid;gap:7px;color:#d5c29c;font-size:12px;font-weight:700}
.vx-review-form input,.vx-review-form textarea,.vx-review-form select{width:100%;box-sizing:border-box;background:#101319;color:#eee;border:1px solid #48515d;padding:12px;border-radius:6px;font:inherit}
.vx-review-form input:focus,.vx-review-form textarea:focus,.vx-review-form select:focus{outline:1px solid #c5a66b;border-color:#c5a66b}
.vx-review-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;margin-top:22px}
.vx-review{padding:17px;border:1px solid #373e49;border-radius:9px;background:#1d222a;min-width:0}
.vx-review-head{display:flex;justify-content:space-between;gap:12px;align-items:center}
.vx-review small{color:#d2b579;white-space:nowrap}
.vx-review p{font-size:12px;margin-bottom:0;overflow-wrap:anywhere}
.vx-message{color:#d2b579;min-height:20px;font-size:12px}
.vx-auth-status{font-size:12px;color:#c8b48c}
@media(max-width:600px){.vx-review-area{margin:36px 12px;padding:18px}.vx-heart-card{align-items:flex-start;flex-direction:column}.vx-review-form{padding:15px}}
`;
document.head.append(style);

const footer = document.querySelector(".site-footer");
if (footer && !document.getElementById("vortexReviews")) {
  const panel = document.createElement("section");
  panel.id = "vortexReviews";
  panel.className = "vx-review-area";
  panel.innerHTML = `
    <div class="vx-community-head">
      <div><div class="eyebrow">VORTEX COMMUNITY</div><h2>Built by developers. Supported by you.</h2>
        <p class="vx-community-sub">Sign in, leave a rating, and show your support. Community reactions are saved to the VORTEX database and shared across devices.</p></div>
      <div class="vx-auth-status" id="vxAuthStatus" aria-live="polite">Checking account…</div>
    </div>
    <div class="vx-heart-card">
      <button class="vx-heart-button" id="vxHeartButton" type="button" aria-pressed="false"><span class="vx-heart-icon" aria-hidden="true">♡</span><span id="vxHeartLabel">Support VORTEX</span></button>
      <div><div class="vx-heart-count" id="vxHeartCount">—</div><div class="vx-heart-note">community supporters · saved permanently</div></div>
    </div>
    <div id="vortexAuthPanel">
      <b>Choose your sign-in method</b>
      <div class="vx-social">
        <button type="button" data-provider="google">Continue with Google</button>
        <button type="button" data-provider="github">Continue with GitHub</button>
        <button type="button" data-provider="facebook">Continue with Facebook</button>
      </div>
      <p class="vx-message" id="vxAuthMessage" role="status"></p>
    </div>
    <form class="vx-review-form" id="vxReviewForm">
      <h3 style="margin:0;color:#e0c58f">Rate VORTEX Studio</h3>
      <label>Display name<input id="vxDisplayName" maxlength="60" required placeholder="Your public display name"></label>
      <label>Your rating<select id="vxRating"><option value="5">★★★★★ — Excellent</option><option value="4">★★★★ — Very good</option><option value="3">★★★ — Good</option><option value="2">★★ — Needs work</option><option value="1">★ — Poor</option></select></label>
      <label>Comment (optional)<textarea id="vxComment" maxlength="1000" rows="3" placeholder="Share constructive feedback"></textarea></label>
      <button class="vx-submit" type="submit">Save my rating</button>
      <p class="vx-message" id="vxReviewMessage" role="status"></p>
    </form>
    <div class="vx-review-list" id="vxReviewList" aria-live="polite"></div>`;
  footer.parentNode.insertBefore(panel, footer);
}

const authMessage = document.getElementById("vxAuthMessage");
document.querySelectorAll("[data-provider]").forEach(button => {
  button.addEventListener("click", async () => {
    const provider = button.dataset.provider;
    button.disabled = true;
    if (authMessage) authMessage.textContent = "Connecting to " + provider + "…";
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + "/studio/" }
    });
    if (error) {
      if (authMessage) authMessage.textContent = error.message;
      button.disabled = false;
    }
  });
});

async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) console.error("VORTEX session:", error.message);
  return data?.session || null;
}

async function refreshAccount() {
  const session = await getSession();
  const button = document.getElementById("vortexAccountBtn");
  if (button) button.textContent = session ? "Account · Sign out" : "Sign in";
  const user = session?.user;
  const display = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "";
  const input = document.getElementById("vxDisplayName");
  if (input && !input.value && display) input.value = display.slice(0, 60);
  const status = document.getElementById("vxAuthStatus");
  if (status) status.textContent = user ? "Signed in · " + display : "Not signed in";
  if (authMessage) authMessage.textContent = user ? "You are signed in. You can support VORTEX and submit one rating." : "Sign in to add your heart and rate VORTEX.";
  const heart = document.getElementById("vxHeartButton");
  if (heart) heart.disabled = !user;
  await refreshHeart();
}

async function refreshHeart() {
  const countEl = document.getElementById("vxHeartCount");
  const button = document.getElementById("vxHeartButton");
  if (!countEl || !button) return;
  const [{ count, error: countError }, session] = await Promise.all([
    supabase.from("vortex_likes").select("*", { count: "exact", head: true }),
    getSession()
  ]);
  if (countError) {
    countEl.textContent = "—";
    countEl.title = "Could not load community hearts";
    console.error("VORTEX hearts:", countError.message);
    return;
  }
  countEl.textContent = new Intl.NumberFormat().format(count || 0);
  let liked = false;
  if (session?.user) {
    const { data, error } = await supabase.from("vortex_likes").select("user_id").eq("user_id", session.user.id).maybeSingle();
    if (!error) liked = !!data;
  }
  button.setAttribute("aria-pressed", String(liked));
  button.querySelector(".vx-heart-icon").textContent = liked ? "♥" : "♡";
  document.getElementById("vxHeartLabel").textContent = liked ? "You support VORTEX" : "Support VORTEX";
}

document.getElementById("vxHeartButton")?.addEventListener("click", async () => {
  const button = document.getElementById("vxHeartButton");
  const session = await getSession();
  if (!session?.user) {
    if (authMessage) authMessage.textContent = "Sign in first to save your heart.";
    document.getElementById("vortexAuthPanel")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  button.disabled = true;
  const liked = button.getAttribute("aria-pressed") === "true";
  const result = liked
    ? await supabase.from("vortex_likes").delete().eq("user_id", session.user.id)
    : await supabase.from("vortex_likes").insert({ user_id: session.user.id });
  if (result.error) {
    if (authMessage) authMessage.textContent = result.error.message;
  } else if (authMessage) {
    authMessage.textContent = liked ? "Your heart was removed." : "Your support has been saved. Thank you!";
  }
  await refreshHeart();
  button.disabled = false;
});

async function loadReviews() {
  const list = document.getElementById("vxReviewList");
  if (!list) return;
  const { data, error } = await supabase.from("vortex_reviews")
    .select("display_name,rating,comment,created_at")
    .order("created_at", { ascending: false }).limit(30);
  if (error) { list.textContent = "Reviews are temporarily unavailable."; console.error(error.message); return; }
  list.replaceChildren();
  if (!data?.length) { list.textContent = "Be the first to rate VORTEX."; return; }
  for (const review of data) {
    const card = document.createElement("article"); card.className = "vx-review";
    const head = document.createElement("div"); head.className = "vx-review-head";
    const title = document.createElement("b"); title.textContent = review.display_name;
    const stars = document.createElement("small"); stars.textContent = "★".repeat(review.rating) + "☆".repeat(5-review.rating);
    const body = document.createElement("p"); body.textContent = review.comment || "No written comment.";
    head.append(title, stars); card.append(head, body); list.append(card);
  }
}

document.getElementById("vxReviewForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  const message = document.getElementById("vxReviewMessage");
  const session = await getSession();
  if (!session?.user) { message.textContent = "Please sign in first."; return; }
  const display_name = document.getElementById("vxDisplayName").value.trim();
  const rating = Number(document.getElementById("vxRating").value);
  const comment = document.getElementById("vxComment").value.trim() || null;
  if (!display_name || display_name.length > 60 || !Number.isInteger(rating) || rating < 1 || rating > 5) return;
  const { error } = await supabase.from("vortex_reviews").upsert({
    user_id: session.user.id, display_name, rating, comment, updated_at: new Date().toISOString()
  }, { onConflict: "user_id" });
  message.textContent = error ? error.message : "Your rating has been saved.";
  if (!error) await loadReviews();
});

const headerActions = document.querySelector(".header-actions");
if (headerActions && !document.getElementById("vortexAccountBtn")) {
  const btn = document.createElement("button");
  btn.id = "vortexAccountBtn"; btn.className = "vx-auth-btn"; btn.textContent = "Sign in";
  headerActions.prepend(btn);
  btn.addEventListener("click", async () => {
    const session = await getSession();
    if (session) {
      if (confirm("Sign out of VORTEX?")) await supabase.auth.signOut();
    } else {
      document.getElementById("vortexAuthPanel")?.scrollIntoView({ behavior: "smooth" });
    }
  });
}

supabase.auth.onAuthStateChange(() => {
  refreshAccount();
  loadReviews();
});
await refreshAccount();
await loadReviews();

supabase.channel("vortex-community-hearts")
  .on("postgres_changes", { event: "*", schema: "public", table: "vortex_likes" }, () => refreshHeart())
  .subscribe();
