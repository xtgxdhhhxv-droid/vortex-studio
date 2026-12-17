import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://mjuzhwgftnpinqaclxoc.supabase.co";
const SUPABASE_KEY = "sb_publishable_qZPOw-MkZumSsQ67UsCjIw_BZozFrQ1";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const providers = ["google", "github", "facebook"];

const style = document.createElement("style");
style.textContent = `
.vx-auth-btn,.vx-submit{background:#b99a58;color:#171717;border:1px solid #b99a58;padding:10px 15px;font-weight:700;cursor:pointer;border-radius:4px}
.vx-auth-btn{margin-inline-start:8px}.vx-social{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}
.vx-social button,.vx-secondary{background:#202127;color:#e9e4d8;border:1px solid #555;padding:10px 14px;border-radius:4px;cursor:pointer}
.vx-review-area{max-width:1100px;margin:60px auto;padding:28px;border:1px solid #51452f;background:#17191e;color:#eee}
.vx-review-area h2{color:#d4b36b}.vx-review-form{display:grid;gap:12px;max-width:600px}
.vx-review-form input,.vx-review-form textarea,.vx-review-form select{background:#101115;color:#eee;border:1px solid #555;padding:12px;border-radius:4px}
.vx-review-list{display:grid;gap:12px;margin-top:24px}.vx-review{padding:16px;border:1px solid #393a3f;border-radius:4px}
.vx-review small{color:#c8a968}.vx-message{color:#c8a968;min-height:22px}
`;
document.head.append(style);

const headerActions = document.querySelector(".header-actions");
if (headerActions && !document.getElementById("vortexAccountBtn")) {
  const btn = document.createElement("button");
  btn.id = "vortexAccountBtn"; btn.className = "vx-auth-btn"; btn.textContent = "Sign in";
  headerActions.prepend(btn);
  btn.addEventListener("click", async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      if (confirm("Sign out of VORTEX?")) await supabase.auth.signOut();
    } else {
      document.getElementById("vortexAuthPanel")?.scrollIntoView({ behavior: "smooth" });
    }
  });
}

const footer = document.querySelector(".site-footer");
if (footer && !document.getElementById("vortexReviews")) {
  const panel = document.createElement("section");
  panel.id = "vortexReviews"; panel.className = "vx-review-area";
  panel.innerHTML = `
    <h2>VORTEX Community</h2>
    <p>Sign in to rate VORTEX Studio and share feedback with the community.</p>
    <div id="vortexAuthPanel">
      <div class="vx-social">
        <button data-provider="google">Continue with Google</button>
        <button data-provider="github">Continue with GitHub</button>
        <button data-provider="facebook">Continue with Facebook</button>
      </div>
      <p class="vx-message" id="vxAuthMessage" role="status"></p>
    </div>
    <form class="vx-review-form" id="vxReviewForm">
      <label>Display name<input id="vxDisplayName" maxlength="60" required placeholder="Your public display name"></label>
      <label>Rating<select id="vxRating"><option value="5">★★★★★ — Excellent</option><option value="4">★★★★ — Very good</option><option value="3">★★★ — Good</option><option value="2">★★ — Needs work</option><option value="1">★ — Poor</option></select></label>
      <label>Comment (optional)<textarea id="vxComment" maxlength="1000" rows="3" placeholder="Share constructive feedback"></textarea></label>
      <button class="vx-submit" type="submit">Submit rating</button>
      <p class="vx-message" id="vxReviewMessage" role="status"></p>
    </form>
    <div class="vx-review-list" id="vxReviewList" aria-live="polite"></div>`;
  footer.parentNode.insertBefore(panel, footer);
}

document.querySelectorAll("[data-provider]").forEach(button => {
  button.addEventListener("click", async () => {
    const provider = button.dataset.provider;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + "/studio/" }
    });
    if (error) document.getElementById("vxAuthMessage").textContent = error.message;
  });
});

async function refreshAccount() {
  const { data: { session } } = await supabase.auth.getSession();
  const button = document.getElementById("vortexAccountBtn");
  if (button) button.textContent = session ? "Account · Sign out" : "Sign in";
  const name = session?.user?.user_metadata?.full_name || session?.user?.user_metadata?.name || "";
  const input = document.getElementById("vxDisplayName");
  if (input && !input.value && name) input.value = name.slice(0, 60);
  const message = document.getElementById("vxAuthMessage");
  if (message) message.textContent = session ? "Signed in. You can submit one rating and update it later." : "Choose a sign-in provider to rate VORTEX.";
}
async function loadReviews() {
  const list = document.getElementById("vxReviewList");
  const { data, error } = await supabase.from("vortex_reviews")
    .select("display_name,rating,comment,created_at").order("created_at", { ascending: false }).limit(30);
  if (error) { list.textContent = "Reviews are temporarily unavailable."; return; }
  list.replaceChildren();
  if (!data?.length) { list.textContent = "Be the first to rate VORTEX."; return; }
  for (const review of data) {
    const card = document.createElement("article"); card.className = "vx-review";
    const title = document.createElement("b"); title.textContent = review.display_name + " ";
    const stars = document.createElement("small"); stars.textContent = "★".repeat(review.rating) + "☆".repeat(5-review.rating);
    const body = document.createElement("p"); body.textContent = review.comment || "No written comment.";
    card.append(title, stars, body); list.append(card);
  }
}
document.getElementById("vxReviewForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  const message = document.getElementById("vxReviewMessage");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { message.textContent = "Please sign in first."; return; }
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
supabase.auth.onAuthStateChange(() => { refreshAccount(); });
await refreshAccount();
await loadReviews();
