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
.vx-social button{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:44px}
.vx-provider-icon{width:19px;height:19px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 19px}
.vx-provider-icon svg{width:19px;height:19px;display:block}
#vxProfileSection[hidden],#vxReviewForm[hidden],#vortexAuthPanel[hidden]{display:none!important}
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
        <button type="button" data-provider="google"><span class="vx-provider-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.91c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.4 37.98 46.98 31.9 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg></span>Continue with Google</button>
        <button type="button" data-provider="github"><span class="vx-provider-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54v-2.08c-3.1.67-3.75-1.32-3.75-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.76 2.1 3.48 1.48.1-.72.39-1.22.7-1.5-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.04-1.15 3.04-1.15.61 1.54.23 2.68.12 2.96.71.78 1.14 1.78 1.14 3.01 0 4.29-2.61 5.23-5.1 5.5.4.35.75 1.02.75 2.06v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9z"/></svg></span>Continue with GitHub</button>
        <button type="button" data-provider="facebook"><span class="vx-provider-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.09 4.39 23.08 10.13 24v-8.44H7.08v-3.49h3.05V9.4c0-3.03 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.27h3.32l-.53 3.49h-2.79V24C19.61 23.08 24 18.09 24 12.07z"/></svg></span>Continue with Facebook</button>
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
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: new URL("/studio/", window.location.origin).toString() }
      });
      if (error) {
        if (authMessage) authMessage.textContent = error.message;
        button.disabled = false;
      }
    } catch (error) {
      if (authMessage) authMessage.textContent = error?.message || "Could not start sign-in. Please try again.";
      button.disabled = false;
    }
  });
});

async function withTimeout(promise, label = "Request", milliseconds = 15000) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = window.setTimeout(() => reject(new Error(label + " timed out. Check your connection and try again.")), milliseconds);
      })
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}

async function getSession() {
  try {
    const { data, error } = await withTimeout(supabase.auth.getSession(), "Account check");
    if (error) throw error;
    return data?.session || null;
  } catch (error) {
    console.error("VORTEX session:", error);
    throw error;
  }
}

async function refreshAccount() {
  const session = await getSession();
  const button = document.getElementById("vortexAccountBtn");
  if (button) button.textContent = session ? "Account · Sign out" : "Sign in";
  const user = session?.user;
  const display = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "";
  if (button) {
    button.hidden = !!user;
    button.setAttribute("aria-label", user ? "Signed in" : "Sign in");
  }
  const input = document.getElementById("vxDisplayName");
  if (input && !input.value && display) input.value = display.slice(0, 60);
  const status = document.getElementById("vxAuthStatus");
  if (status) status.textContent = user ? "Signed in · " + display : "Not signed in";
  const authPanel = document.getElementById("vortexAuthPanel");
  if (authPanel) authPanel.hidden = !!user;
  const reviewForm = document.getElementById("vxReviewForm");
  if (reviewForm) reviewForm.hidden = !user;
  if (authMessage) authMessage.textContent = user ? "You are signed in. You can support VORTEX and submit one rating." : "Sign in to add your heart and rate VORTEX.";
  const heart = document.getElementById("vxHeartButton");
  if (heart) heart.disabled = !user;
  await refreshHeart();
}

async function refreshHeart() {
  const countEl = document.getElementById("vxHeartCount");
  const button = document.getElementById("vxHeartButton");
  if (!countEl || !button) return;
  let countResult, session;
  try {
    [countResult, session] = await Promise.all([
      withTimeout(supabase.from("vortex_likes").select("user_id", { count: "exact", head: true }), "Loading community likes"),
      getSession()
    ]);
  } catch (error) {
    countEl.textContent = "—";
    countEl.title = error?.message || "Could not load community hearts";
    console.error("VORTEX hearts:", error);
    return;
  }
  const { count, error: countError } = countResult;
  if (countError) {
    countEl.textContent = "—";
    countEl.title = "Could not load community hearts";
    console.error("VORTEX hearts:", countError.message);
    return;
  }
  countEl.textContent = new Intl.NumberFormat().format(count || 0);
  let liked = false;
  if (session?.user) {
    const { data, error } = await withTimeout(supabase.from("vortex_likes").select("user_id").eq("user_id", session.user.id).maybeSingle(), "Checking your like");
    if (!error) liked = !!data;
  }
  button.setAttribute("aria-pressed", String(liked));
  button.querySelector(".vx-heart-icon").textContent = liked ? "♥" : "♡";
  document.getElementById("vxHeartLabel").textContent = liked ? "You support VORTEX" : "Support VORTEX";
}

document.getElementById("vxHeartButton")?.addEventListener("click", async () => {
  const button = document.getElementById("vxHeartButton");
  if (button.disabled) return;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  const label = document.getElementById("vxHeartLabel");
  const previousLabel = label?.textContent || "Support VORTEX";
  if (label) label.textContent = "Saving…";
  try {
    const session = await getSession();
    if (!session?.user) {
      if (authMessage) authMessage.textContent = "Sign in first to save your heart.";
      document.getElementById("vortexAuthPanel")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const liked = button.getAttribute("aria-pressed") === "true";
    const result = await withTimeout(
      liked
        ? supabase.from("vortex_likes").delete().eq("user_id", session.user.id)
        : supabase.from("vortex_likes").insert({ user_id: session.user.id }),
      "Saving your support"
    );
    if (result.error) throw result.error;
    if (authMessage) authMessage.textContent = liked ? "Your heart was removed." : "Your support has been saved. Thank you!";
    await refreshHeart();
  } catch (error) {
    console.error("VORTEX like action:", error);
    if (authMessage) authMessage.textContent = error?.message || "Could not save your support. Please try again.";
    if (label) label.textContent = previousLabel;
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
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
  const form = event.currentTarget;
  const message = document.getElementById("vxReviewMessage");
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  if (message) message.textContent = "Publishing your rating…";
  try {
    const session = await getSession();
    if (!session?.user) throw new Error("Please sign in first.");
    const display_name = document.getElementById("vxDisplayName").value.trim();
    const rating = Number(document.getElementById("vxRating").value);
    const comment = document.getElementById("vxComment").value.trim() || null;
    if (!display_name || display_name.length > 60 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error("Enter a name and choose a rating from 1 to 5.");
    }
    const { error } = await withTimeout(supabase.from("vortex_reviews").upsert({
      user_id: session.user.id, display_name, rating, comment, updated_at: new Date().toISOString()
    }, { onConflict: "user_id" }), "Publishing your rating");
    if (error) throw error;
    if (message) message.textContent = "Your rating is now published on the VORTEX community page.";
    await loadReviews();
  } catch (error) {
    console.error("VORTEX review submit:", error);
    if (message) message.textContent = error?.message || "Could not publish your rating. Please try again.";
  } finally {
    if (submit) submit.disabled = false;
  }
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

// Supabase auth callbacks must not await Supabase operations directly. Defer UI
// refreshes so a second sign-in/sign-out cannot stall the auth event queue.
supabase.auth.onAuthStateChange(() => {
  window.setTimeout(() => {
    void refreshAccount();
    void loadReviews();
  }, 0);
});
await refreshAccount();
await loadReviews();

supabase.channel("vortex-community-hearts")
  .on("postgres_changes", { event: "*", schema: "public", table: "vortex_likes" }, () => refreshHeart())
  .subscribe();


// VORTEX account profile: members can edit their public display name.
const profileStyle = document.createElement("style");
profileStyle.textContent = `
.vx-profile{margin:22px 0;padding:20px;border:1px solid #494334;border-radius:10px;background:#191d24}
.vx-profile h3{margin:0 0 8px;color:#e0c58f}
.vx-profile-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
.vx-profile label{display:grid;gap:7px;color:#d5c29c;font-size:12px;font-weight:700}
.vx-profile input{width:100%;box-sizing:border-box;background:#101319;color:#eee;border:1px solid #48515d;padding:12px;border-radius:6px;font:inherit}
.vx-profile input:focus{outline:1px solid #c5a66b;border-color:#c5a66b}
.vx-profile input[readonly]{opacity:.65;cursor:not-allowed}
.vx-profile-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:14px}
`;
document.head.append(profileStyle);

const communityPanel = document.getElementById("vortexReviews");
if (communityPanel && !document.getElementById("vxProfileForm")) {
  const profile = document.createElement("section");
  profile.id = "vxProfileSection";
  profile.className = "vx-profile";
  profile.hidden = true;
  profile.innerHTML = `
    <h3>My VORTEX account</h3>
    <p class="vx-community-sub">Update the name shown beside your community rating. Your sign-in email stays private.</p>
    <form id="vxProfileForm">
      <div class="vx-profile-grid">
        <label>Public display name<input id="vxProfileName" maxlength="60" required placeholder="Enter your display name"></label>
        <label>Account email<input id="vxProfileEmail" type="email" readonly aria-readonly="true" placeholder="Sign in to view email"></label>
      </div>
      <div class="vx-profile-actions">
        <button class="vx-submit" type="submit" id="vxProfileSave">Save profile</button>
        <span class="vx-message" id="vxProfileMessage" role="status" aria-live="polite"></span>
      </div>
    </form>`;
  const reviewForm = document.getElementById("vxReviewForm");
  if (reviewForm) communityPanel.insertBefore(profile, reviewForm);
}

async function refreshProfile() {
  const session = await getSession();
  const user = session?.user;
  const nameInput = document.getElementById("vxProfileName");
  const emailInput = document.getElementById("vxProfileEmail");
  const message = document.getElementById("vxProfileMessage");
  const save = document.getElementById("vxProfileSave");
  const profileSection = document.getElementById("vxProfileSection");
  if (profileSection) profileSection.hidden = !user;
  if (nameInput) {
    nameInput.disabled = !user;
    nameInput.value = user
      ? (user.user_metadata?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "")
      : "";
  }
  if (emailInput) emailInput.value = user?.email || "";
  if (save) save.disabled = !user;
  if (message && !user) message.textContent = "Sign in to edit your profile.";
}

document.getElementById("vxProfileForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  const session = await getSession();
  const message = document.getElementById("vxProfileMessage");
  const save = document.getElementById("vxProfileSave");
  const displayName = document.getElementById("vxProfileName")?.value.trim();
  if (!session?.user) { if (message) message.textContent = "Please sign in first."; return; }
  if (!displayName || displayName.length > 60) {
    if (message) message.textContent = "Enter a name between 1 and 60 characters.";
    return;
  }
  if (save) save.disabled = true;
  if (message) message.textContent = "Saving profile…";
  const { error: profileError } = await supabase.auth.updateUser({
    data: { display_name: displayName, full_name: displayName }
  });
  if (profileError) {
    if (message) message.textContent = profileError.message;
    if (save) save.disabled = false;
    return;
  }
  const { error: reviewError } = await supabase.from("vortex_reviews")
    .update({ display_name: displayName, updated_at: new Date().toISOString() })
    .eq("user_id", session.user.id);
  if (message) message.textContent = reviewError
    ? "Profile saved. Your previous rating name could not be updated yet."
    : "Profile saved successfully.";
  const reviewName = document.getElementById("vxDisplayName");
  if (reviewName) reviewName.value = displayName;
  await refreshAccount();
  await refreshProfile();
  await loadReviews();
  if (save) save.disabled = false;
});

const originalRefreshAccount = refreshAccount;
refreshAccount = async function() {
  await originalRefreshAccount();
  await refreshProfile();
};
await refreshProfile();


// VORTEX COMMUNITY REPORTS — public feed with authenticated publishing.
const reportStyle = document.createElement("style");
reportStyle.textContent = `
.vx-reports{margin:32px 0 0;padding:22px;border:1px solid #494334;border-radius:12px;background:#171b22}
.vx-reports h3{color:#e0c58f;margin:0 0 8px}
.vx-report-form{display:grid;gap:12px;margin:18px 0 24px;padding:18px;background:#1e232c;border:1px solid #3c4652;border-radius:9px}
.vx-report-form[hidden]{display:none!important}
.vx-report-form label{display:grid;gap:7px;color:#d5c29c;font-size:12px;font-weight:700}
.vx-report-form input,.vx-report-form textarea,.vx-report-form select{width:100%;box-sizing:border-box;background:#101319;color:#eee;border:1px solid #48515d;padding:12px;border-radius:6px;font:inherit}
.vx-report-form textarea{min-height:130px;resize:vertical}
.vx-report-feed{display:grid;gap:14px}
.vx-report-card{padding:18px;border:1px solid #353e49;border-radius:10px;background:#1d222a;min-width:0}
.vx-report-author{display:flex;align-items:center;gap:11px;margin-bottom:14px}
.vx-report-avatar{width:42px;height:42px;border-radius:50%;object-fit:cover;background:#353b45;display:grid;place-items:center;color:#e6ca91;font-weight:800;flex:0 0 42px}
.vx-report-author-name{color:#f1e5cc;font-weight:750}
.vx-report-meta{font-size:11px;color:#9ba7b5;margin-top:3px}
.vx-report-category{margin-left:auto;border:1px solid #65563e;border-radius:20px;padding:4px 9px;color:#d9bd87;font-size:10px}
.vx-report-title{color:#f2e6d0;font-size:18px;margin:0 0 9px;overflow-wrap:anywhere}
.vx-report-body{color:#c1c9d3;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
.vx-report-actions{display:flex;justify-content:flex-end;margin-top:12px}
.vx-report-delete{background:transparent;border:1px solid #73535a;color:#e7b6bd;padding:7px 11px;border-radius:6px;cursor:pointer}
.vx-report-empty{color:#9ca6b3;padding:20px;text-align:center;border:1px dashed #48515d;border-radius:9px}
@media(max-width:600px){.vx-reports{padding:15px}.vx-report-card{padding:14px}}
`;
document.head.append(reportStyle);

const reportPanel = document.getElementById("vortexReviews");
if (reportPanel && !document.getElementById("vxReportsSection")) {
  const section = document.createElement("section");
  section.id = "vxReportsSection";
  section.className = "vx-reports";
  section.innerHTML = `
    <div class="eyebrow">VORTEX COMMUNITY FEED</div>
    <h3>Developer reports</h3>
    <p class="vx-community-sub">Share project updates, tutorials, questions and showcases with the VORTEX community.</p>
    <form id="vxReportForm" class="vx-report-form" hidden>
      <label>Report title<input id="vxReportTitle" maxlength="120" minlength="3" required placeholder="Give your report a clear title"></label>
      <label>Category<select id="vxReportCategory"><option>General</option><option>Showcase</option><option>Tutorial</option><option>Update</option><option>Question</option></select></label>
      <label>Report content<textarea id="vxReportBody" maxlength="5000" minlength="10" required placeholder="Write your report…"></textarea></label>
      <button class="vx-submit" id="vxReportSubmit" type="submit">Publish report</button>
      <p class="vx-message" id="vxReportMessage" role="status" aria-live="polite"></p>
    </form>
    <div id="vxReportSignIn" class="vx-report-empty">Sign in to publish a report. You can read community reports below.</div>
    <div id="vxReportFeed" class="vx-report-feed" aria-live="polite"><div class="vx-report-empty">Loading community reports…</div></div>`;
  const reviews = document.getElementById("vxReviewList");
  if (reviews) reviews.insertAdjacentElement("afterend", section);
  else reportPanel.append(section);
}

function safeAvatarUrl(value) {
  if (typeof value !== "string" || !value) return "";
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : ""; }
  catch { return ""; }
}

async function ensureVortexProfile(user) {
  if (!user) return null;
  const { data: existing, error: readError } = await supabase
    .from("vortex_profiles").select("user_id,display_name,avatar_url").eq("user_id", user.id).maybeSingle();
  if (readError) throw readError;
  if (existing) return existing;
  const metadata = user.user_metadata || {};
  const displayName = String(metadata.display_name || metadata.full_name || metadata.name || user.email?.split("@")[0] || "VORTEX Member").trim().slice(0,60);
  const avatarUrl = safeAvatarUrl(metadata.avatar_url || metadata.picture || metadata.photo_url || "");
  const { data, error } = await supabase.from("vortex_profiles")
    .insert({user_id:user.id,display_name:displayName,avatar_url:avatarUrl || null})
    .select("user_id,display_name,avatar_url").single();
  if (error) throw error;
  return data;
}

async function refreshCommunityReports() {
  const feed = document.getElementById("vxReportFeed");
  if (!feed) return;
  const { data, error } = await supabase.from("vortex_reports")
    .select("id,user_id,title,body,category,created_at,vortex_profiles!vortex_reports_user_id_fkey(display_name,avatar_url)")
    .order("created_at",{ascending:false}).limit(40);
  if (error) {
    feed.replaceChildren();
    const empty = document.createElement("div"); empty.className="vx-report-empty";
    empty.textContent="Community reports are temporarily unavailable.";
    feed.append(empty); console.error("VORTEX reports:",error); return;
  }
  feed.replaceChildren();
  if (!data?.length) {
    const empty = document.createElement("div"); empty.className="vx-report-empty";
    empty.textContent="No reports yet. Be the first to share a VORTEX update.";
    feed.append(empty); return;
  }
  const session = await getSession().catch(()=>null);
  for (const report of data) {
    const card=document.createElement("article"); card.className="vx-report-card";
    const author=document.createElement("div"); author.className="vx-report-author";
    const avatarUrl=safeAvatarUrl(report.vortex_profiles?.avatar_url);
    let avatar;
    if (avatarUrl) { avatar=document.createElement("img"); avatar.src=avatarUrl; avatar.alt=""; avatar.className="vx-report-avatar"; avatar.loading="lazy"; }
    else { avatar=document.createElement("div"); avatar.className="vx-report-avatar"; avatar.textContent=(report.vortex_profiles?.display_name||"V").slice(0,1).toUpperCase(); }
    const authorText=document.createElement("div");
    const name=document.createElement("div"); name.className="vx-report-author-name"; name.textContent=report.vortex_profiles?.display_name||"VORTEX Member";
    const meta=document.createElement("div"); meta.className="vx-report-meta"; meta.textContent=new Date(report.created_at).toLocaleString();
    authorText.append(name,meta);
    const category=document.createElement("span"); category.className="vx-report-category"; category.textContent=report.category;
    author.append(avatar,authorText,category);
    const title=document.createElement("h4"); title.className="vx-report-title"; title.textContent=report.title;
    const body=document.createElement("p"); body.className="vx-report-body"; body.textContent=report.body;
    card.append(author,title,body);
    if (session?.user?.id===report.user_id) {
      const actions=document.createElement("div"); actions.className="vx-report-actions";
      const remove=document.createElement("button"); remove.className="vx-report-delete"; remove.type="button"; remove.textContent="Delete report";
      remove.addEventListener("click",async()=>{
        if(!confirm("Delete this report?")) return;
        remove.disabled=true;
        const {error:deleteError}=await supabase.from("vortex_reports").delete().eq("id",report.id);
        if(deleteError){alert(deleteError.message);remove.disabled=false;return;}
        await refreshCommunityReports();
      });
      actions.append(remove); card.append(actions);
    }
    feed.append(card);
  }
}

const reportForm=document.getElementById("vxReportForm");
if(reportForm){
  reportForm.addEventListener("submit",async event=>{
    event.preventDefault();
    const session=await getSession();
    const message=document.getElementById("vxReportMessage");
    const submit=document.getElementById("vxReportSubmit");
    if(!session?.user){if(message)message.textContent="Sign in before publishing.";return;}
    const title=document.getElementById("vxReportTitle").value.trim();
    const body=document.getElementById("vxReportBody").value.trim();
    const category=document.getElementById("vxReportCategory").value;
    if(title.length<3||title.length>120||body.length<10||body.length>5000){if(message)message.textContent="Title must be 3–120 characters and report 10–5000 characters.";return;}
    if(submit)submit.disabled=true;
    if(message)message.textContent="Publishing report…";
    try{
      await ensureVortexProfile(session.user);
      const {error}=await withTimeout(supabase.from("vortex_reports").insert({user_id:session.user.id,title,body,category}),"Publishing report");
      if(error)throw error;
      reportForm.reset();
      if(message)message.textContent="Your report has been published.";
      await refreshCommunityReports();
    }catch(error){if(message)message.textContent=error?.message||"Could not publish this report.";}
    finally{if(submit)submit.disabled=false;}
  });
}

async function refreshCommunityAccess(){
  const session=await getSession().catch(()=>null);
  const form=document.getElementById("vxReportForm");
  const signIn=document.getElementById("vxReportSignIn");
  if(form)form.hidden=!session?.user;
  if(signIn)signIn.hidden=!!session?.user;
  if(session?.user){
    try{await ensureVortexProfile(session.user);}
    catch(error){console.warn("VORTEX profile sync:",error);}
  }
  await refreshCommunityReports();
}
supabase.auth.onAuthStateChange(()=>{
  window.setTimeout(()=>{void refreshCommunityAccess();},0);
});
void refreshCommunityAccess();
supabase.channel("vortex-community-reports")
  .on("postgres_changes",{event:"*",schema:"public",table:"vortex_reports"},()=>void refreshCommunityReports())
  .subscribe();

// Save profile edits to the public profile record; the account email remains private.
document.getElementById("vxProfileForm")?.addEventListener("submit",async()=>{
  window.setTimeout(async()=>{
    const session=await getSession().catch(()=>null);
    if(!session?.user)return;
    const displayName=document.getElementById("vxProfileName")?.value.trim();
    if(!displayName)return;
    const metadata=session.user.user_metadata||{};
    const avatarUrl=safeAvatarUrl(metadata.avatar_url||metadata.picture||metadata.photo_url||"");
    const {error}=await supabase.from("vortex_profiles").upsert({
      user_id:session.user.id,display_name:displayName,avatar_url:avatarUrl||null,updated_at:new Date().toISOString()
    },{onConflict:"user_id"});
    if(error)console.error("VORTEX public profile update:",error);
    await refreshCommunityReports();
  },300);
});
