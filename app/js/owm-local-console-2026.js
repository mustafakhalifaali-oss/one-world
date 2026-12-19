(function () {
  "use strict";
  const TOKEN_KEY = "owm_v2_token";

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k === "html") node.innerHTML = v;
      else if (k === "style") node.style.cssText = v;
      else node.setAttribute(k, v);
    });
    children.forEach((c) => node.appendChild(c));
    return node;
  }

  function formatSummary(obj) {
    if (!obj || typeof obj !== "object") return String(obj ?? "");
    const target = obj.intent && typeof obj.intent === "object" ? obj.intent
      : (obj.user && typeof obj.user === "object" ? obj.user : obj);
    const parts = [];
    if (obj.ok !== undefined) parts.push("ok: " + String(obj.ok));
    if (target.id !== undefined) parts.push("id: #" + String(target.id));
    if (target.status) parts.push("status: " + String(target.status));
    if (target.gateway_mode) parts.push("mode: " + String(target.gateway_mode));
    if (target.currency) parts.push("currency: " + String(target.currency));
    if (target.amount_cents !== undefined) parts.push("amount_cents: " + String(target.amount_cents));
    if (target.email) parts.push("email: " + String(target.email));
    if (obj.mode) parts.push("engine: " + String(obj.mode));
    if (obj.message) parts.push(String(obj.message));
    if (!parts.length) {
      return Object.entries(target)
        .filter(([, v]) => v !== null && typeof v !== "object")
        .slice(0, 6)
        .map(([k, v]) => k + ": " + String(v))
        .join(" • ") || "Done.";
    }
    return parts.join(" • ");
  }

  async function api(path, opts = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    const tok = localStorage.getItem(TOKEN_KEY);
    if (tok && !headers.Authorization) headers.Authorization = "Bearer " + tok;
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || data.message || ("HTTP " + res.status));
    return data;
  }

  function cleanHomeFeed() {
    const hideSelectors = [
      "#owm13DomainsBar",
      "#owmGlobalEventsHub",
      "#owmSuperAppHub",
      "#owmQuickChips",
      ".v8-hero",
      ".v9-platform-board",
      ".v8-quick-rail",
      "#domains",
      ".v8-connection-band",
      ".v8-featured-section",
      ".v8-centers-section",
      ".v8-final-cta",
      ".v8-transparency"
    ];
    hideSelectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((node) => {
        node.style.display = "none";
      });
    });
  }

  
  function mountSubpageHeader() {
    if (document.getElementById("owmSubpageTopNav")) return;
    if (document.querySelector(".owm-welcome-banner")) return;
    const nav = document.createElement("div");
    nav.id = "owmSubpageTopNav";
    nav.setAttribute("dir", "ltr");
    nav.style.cssText = "max-width:1240px;margin:12px auto 0;padding:10px 14px;border-radius:14px;background:#0f172a;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;color:#f8fafc;font-family:system-ui,sans-serif;";
    nav.innerHTML = `<a href="index.html" style="display:inline-flex;align-items:center;gap:8px;color:#fff;text-decoration:none;font-weight:700;font-size:13px;"><span>🌏</span><span style="padding:2px 6px;border-radius:6px;background:rgba(99,102,241,0.25);border:1px solid rgba(129,140,248,0.45);font-size:11px;">OWM · MATRIX</span><span>← Home Gateway</span></a>
      <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;">
      <a href="services.html" style="color:#93c5fd;text-decoration:none;">Services</a>
      <a href="ai.html" style="color:#93c5fd;text-decoration:none;">AI</a>
      <a href="workspace.html" style="color:#93c5fd;text-decoration:none;">Workspace</a>
      <a href="money.html" style="color:#93c5fd;text-decoration:none;">Money & Plans</a>
      <a href="account.html" style="color:#93c5fd;text-decoration:none;">Account</a>
      <a href="provider.html" style="color:#93c5fd;text-decoration:none;">Providers</a>
      </div>`;
    document.body.insertBefore(nav, document.body.firstChild);
  }

  function mountConsole() {
    mountSubpageHeader();
    cleanHomeFeed();
    if (document.getElementById("owmInteractiveConsole")) return;
    const target = document.querySelector(".owm-welcome-banner") || document.querySelector("main") || document.body;

    const box = el("section", {
      id: "owmInteractiveConsole",
      dir: "ltr",
      style: "max-width:1240px;margin:16px auto 24px;padding:20px;border-radius:18px;background:rgba(15,23,42,0.94);border:1px solid rgba(56,189,248,0.3);color:#f8fafc;text-align:left;"
    });

    const head = el("div", {
      style: "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;"
    }, [
      el("div", {}, [
        el("div", {
          text: "🌏 OWM · MATRIX WORKSPACE & AI ENGINE",
          style: "font-size:12px;letter-spacing:0.06em;color:#7dd3fc;font-weight:700;"
        }),
        el("h3", {
          text: "Interactive AI, Account & Subscriptions Console",
          style: "margin:4px 0 0;font-size:1.15rem;color:#fff;"
        })
      ]),
      el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [
        el("a", { href: "services.html", text: "Domains (13) ↗", style: "padding:7px 11px;border-radius:9px;background:#0284c7;color:#fff;text-decoration:none;font-size:12px;font-weight:600;" }),
        el("a", { href: "ai.html", text: "AI Studio ↗", style: "padding:7px 11px;border-radius:9px;background:#4f46e5;color:#fff;text-decoration:none;font-size:12px;font-weight:600;" }),
        el("a", { href: "account.html", text: "Account & Security ↗", style: "padding:7px 11px;border-radius:9px;background:#1e293b;color:#e2e8f0;text-decoration:none;font-size:12px;border:1px solid #334155;" }),
        el("a", { href: "money.html", text: "Wallet & Plans ↗", style: "padding:7px 11px;border-radius:9px;background:#1e293b;color:#e2e8f0;text-decoration:none;font-size:12px;border:1px solid #334155;" }),
        el("a", { href: "provider.html", text: "Providers & Business ↗", style: "padding:7px 11px;border-radius:9px;background:#1e293b;color:#e2e8f0;text-decoration:none;font-size:12px;border:1px solid #334155;" })
      ])
    ]);

    const grid = el("div", {
      style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;"
    });

    // 1. Live AI Action Card
    const aiInput = el("input", {
      type: "text",
      placeholder: "e.g. flights to Dubai, scholarships, or hotels...",
      style: "width:100%;padding:9px 11px;border-radius:10px;border:1px solid #334155;background:#020617;color:#fff;margin-bottom:8px;box-sizing:border-box;"
    });
    const aiOut = el("div", {
      style: "font-size:12.5px;color:#cbd5e1;max-height:170px;overflow:auto;margin-top:8px;"
    });
    const aiBtn = el("button", {
      type: "button",
      text: "Run AI Assist",
      style: "padding:8px 14px;border-radius:10px;border:0;background:linear-gradient(135deg,#0284c7,#4f46e5);color:#fff;font-weight:600;cursor:pointer;"
    });
    aiBtn.addEventListener("click", async () => {
      aiOut.textContent = "Querying /api/ai/assist...";
      try {
        const q = encodeURIComponent((aiInput.value || "travel and business").trim());
        const d = await api("/api/ai/assist?q=" + q + "&lang=en&limit=4");
        const rawList = d.recommendations || d.suggestedServices || d.results || d.items;
        const items = Array.isArray(rawList) ? rawList : [];
        if (!items.length) {
          aiOut.textContent = formatSummary(d);
          return;
        }
        aiOut.innerHTML = items.map((it) => {
          const title = it.name || it.title || it.id || "Service";
          const dom = it.domain || it.category || "global";
          const id = encodeURIComponent(it.id || title);
          return "<div style=\"padding:6px 8px;margin-bottom:6px;border-radius:8px;background:#0f172a;border:1px solid #1e293b;\"><b>" +
            String(title) + "</b> <span style=\"color:#38bdf8;\">[" + String(dom) + "]</span> — <a href=\"service.html?id=" + id + "\" style=\"color:#93c5fd;\">Open ↗</a></div>";
        }).join("");
      } catch (err) {
        aiOut.textContent = "Error: " + err.message;
      }
    });
    const aiCard = el("div", {
      style: "padding:14px;border-radius:14px;background:#090d1a;border:1px solid #1e293b;"
    }, [
      el("strong", { text: "1. AI Service & Intent Router", style: "display:block;margin-bottom:8px;color:#fff;" }),
      aiInput,
      aiBtn,
      aiOut
    ]);

    // 2. Account & Session Card
    const emailInp = el("input", {
      type: "email",
      placeholder: "founder@oneworldmatrix.org",
      style: "width:100%;padding:8px 10px;border-radius:9px;border:1px solid #334155;background:#020617;color:#fff;margin-bottom:6px;box-sizing:border-box;"
    });
    const passInp = el("input", {
      type: "password",
      placeholder: "Password (min 8 chars)",
      style: "width:100%;padding:8px 10px;border-radius:9px;border:1px solid #334155;background:#020617;color:#fff;margin-bottom:8px;box-sizing:border-box;"
    });
    const authStatus = el("div", {
      text: localStorage.getItem(TOKEN_KEY) ? "Session token stored locally." : "Signed out — login or register.",
      style: "font-size:12px;color:#94a3b8;margin-top:8px;word-break:break-word;"
    });
    const loginBtn = el("button", {
      type: "button",
      text: "Login",
      style: "padding:7px 12px;border-radius:9px;border:0;background:#0284c7;color:#fff;font-weight:600;cursor:pointer;margin-right:6px;"
    });
    const regBtn = el("button", {
      type: "button",
      text: "Register",
      style: "padding:7px 12px;border-radius:9px;border:1px solid #475569;background:#1e293b;color:#fff;cursor:pointer;margin-right:6px;"
    });
    const meBtn = el("button", {
      type: "button",
      text: "Check /me",
      style: "padding:7px 12px;border-radius:9px;border:1px solid #334155;background:transparent;color:#cbd5e1;cursor:pointer;"
    });
    async function doAuth(mode) {
      authStatus.textContent = "Connecting to /api/v2/auth/" + mode + "...";
      try {
        const payload = { email: emailInp.value.trim(), password: passInp.value };
        if (mode === "register") { const nm = emailInp.value.split("@")[0] || "Member"; payload.name = nm; payload.fullName = nm; }
        const d = await api("/api/v2/auth/" + mode, { method: "POST", body: JSON.stringify(payload) });
        if (d.token || d.sessionToken) localStorage.setItem(TOKEN_KEY, d.token || d.sessionToken);
        authStatus.textContent = "Authenticated: " + (d.user?.email || d.user?.name || "OK");
      } catch (err) {
        authStatus.textContent = "Auth error: " + err.message;
      }
    }
    loginBtn.addEventListener("click", () => doAuth("login"));
    regBtn.addEventListener("click", () => doAuth("register"));
    meBtn.addEventListener("click", async () => {
      try {
        const d = await api("/api/v2/me");
        authStatus.textContent = "Active session: " + (d.user?.email || formatSummary(d.user));
      } catch (err) {
        authStatus.textContent = "Session check: " + err.message;
      }
    });
    const authCard = el("div", {
      style: "padding:14px;border-radius:14px;background:#090d1a;border:1px solid #1e293b;"
    }, [
      el("strong", { text: "2. Account & Session Auth", style: "display:block;margin-bottom:8px;color:#fff;" }),
      emailInp,
      passInp,
      el("div", {}, [loginBtn, regBtn, meBtn]),
      authStatus
    ]);

    // 3. Subscriptions & Payment Prep Card
    const plansOut = el("div", {
      text: "Loading subscription plans...",
      style: "font-size:12.5px;color:#cbd5e1;margin-bottom:8px;"
    });
    const prepBtn = el("button", {
      type: "button",
      text: "Prepare Payment Intent",
      style: "padding:7px 12px;border-radius:9px;border:0;background:#10b981;color:#052e16;font-weight:700;cursor:pointer;"
    });
    const prepOut = el("div", {
      style: "font-size:12px;color:#94a3b8;margin-top:8px;word-break:break-word;"
    });
    api("/api/v2/subscriptions/plans").then((d) => {
      const list = Array.isArray(d.plans) ? d.plans : [];
      plansOut.innerHTML = list.map((p) =>
        "<div style=\"padding:5px 8px;margin-bottom:5px;border-radius:7px;background:#0f172a;\"><b>" +
        String(p.nameEn || p.code) + "</b> — $" + String(p.monthlyUsd ?? 0) + "/mo</div>"
      ).join("") || "No plans returned.";
    }).catch((err) => { plansOut.textContent = "Plans load: " + err.message; });

    prepBtn.addEventListener("click", async () => {
      prepOut.textContent = "Preparing payment via /api/v2/payments/prepare...";
      try {
        const d = await api("/api/v2/payments/prepare", {
          method: "POST",
          body: JSON.stringify({ amount: 49, currency: "USD", planCode: "pro" })
        });
        prepOut.textContent = "Prepared: " + formatSummary(d);
      } catch (err) {
        prepOut.textContent = "Payment prep: " + err.message;
      }
    });

    const payCard = el("div", {
      style: "padding:14px;border-radius:14px;background:#090d1a;border:1px solid #1e293b;"
    }, [
      el("strong", { text: "3. Plans & Payment Orchestration", style: "display:block;margin-bottom:8px;color:#fff;" }),
      plansOut,
      prepBtn,
      prepOut
    ]);

    grid.appendChild(aiCard);
    grid.appendChild(authCard);
    grid.appendChild(payCard);
    box.appendChild(head);
    box.appendChild(grid);
    target.insertAdjacentElement("afterend", box);
    setTimeout(cleanHomeFeed, 400);
    setTimeout(cleanHomeFeed, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountConsole);
  } else {
    mountConsole();
  }
})();
