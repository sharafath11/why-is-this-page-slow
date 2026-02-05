document.addEventListener("DOMContentLoaded", () => {
  const analyzeBtn = document.getElementById("analyze");
  const resultsEl = document.getElementById("results");
  const statusEl = document.getElementById("status");
  const aiSummaryEl = document.getElementById("ai-summary");

  if (!analyzeBtn || !resultsEl || !statusEl || !aiSummaryEl) {
    console.error("Missing required panel elements");
    return;
  }

  analyzeBtn.addEventListener("click", () => {
    analyzeBtn.disabled = true;
    statusEl.textContent = "Analyzing page…";
    resultsEl.innerHTML =
      "<div class='loading-line'></div><p class='muted'>Collecting performance signals…</p>";
    aiSummaryEl.innerHTML = "";

    chrome.devtools.inspectedWindow.eval(
      `(() => {
        try {
          const entries = performance.getEntriesByType("resource") || [];
          let totalJS = 0;
          let totalCSS = 0;
          let totalImages = 0;
          let domNodes = document.getElementsByTagName("*").length;
          let imageCount = document.images ? document.images.length : 0;
          const nav = performance.getEntriesByType("navigation")[0];
          const ttfb = nav && nav.responseStart
            ? Math.round(nav.responseStart - nav.requestStart)
            : null;

          for (let i = 0; i < entries.length; i++) {
            if (entries[i].initiatorType === "script") {
              totalJS += entries[i].transferSize || 0;
            }
            if (entries[i].initiatorType === "css") {
              totalCSS += entries[i].transferSize || 0;
            }
            if (entries[i].initiatorType === "img") {
              totalImages += entries[i].transferSize || 0;
            }
          }

          const issues = [];

          if (totalJS > 1024 * 1024) {
            issues.push({
              title: "Too much JavaScript",
              explanation: "Large JavaScript blocks rendering.",
              fix: "Split bundles and defer scripts."
            });
          }

          if (domNodes > 1500) {
            issues.push({
              title: "Large DOM size",
              explanation: "Too many DOM nodes slow rendering.",
              fix: "Remove unnecessary wrappers."
            });
          }

          if (imageCount > 60 || totalImages > 1024 * 1024) {
            issues.push({
              title: "Too many images",
              explanation: "Excessive images increase download time.",
              fix: "Lazy-load images and serve modern formats."
            });
          }

          if (totalCSS > 256 * 1024) {
            issues.push({
              title: "Large CSS payload",
              explanation: "Big stylesheets delay first render.",
              fix: "Remove unused CSS and split critical styles."
            });
          }

          if (ttfb !== null && ttfb > 600) {
            issues.push({
              title: "Slow TTFB",
              explanation: "Server response time is high.",
              fix: "Optimize backend and enable caching."
            });
          }

          return issues;
        } catch (e) {
          return [{
            title: "Analysis failed",
            explanation: e.message,
            fix: "Try another website"
          }];
        }
      })()`,
      (result, error) => {
        analyzeBtn.disabled = false;
        if (error) {
          statusEl.textContent = "Evaluation failed.";
          resultsEl.innerHTML = "<p class='muted'>Try reloading DevTools.</p>";
          return;
        }

        statusEl.textContent = "Analysis complete.";
        renderResults(result || []);
        requestAiSummary(result || []);
      }
    );
  });

  function renderResults(issues) {
    resultsEl.innerHTML = "";

    if (!issues.length) {
      resultsEl.innerHTML = "<p class='muted'>No major issues found.</p>";
      return;
    }

    issues.forEach(issue => {
      const div = document.createElement("div");
      div.className = "card";

      div.innerHTML = `
        <strong>${issue.title}</strong>
        <p>${issue.explanation}</p>
        <p><strong>Fix:</strong> ${issue.fix}</p>
      `;

      resultsEl.appendChild(div);
    });
  }

  function requestAiSummary(issues) {
    if (!issues.length) {
      aiSummaryEl.innerHTML = "";
      return;
    }

    aiSummaryEl.innerHTML =
      "<div class='loading-line'></div><p class='muted'>Generating AI summary…</p>";

    try {
      chrome.runtime.sendMessage(
        { type: "AI_EXPLAIN", payload: { issues } },
        response => {
          if (chrome.runtime.lastError) {
            aiSummaryEl.innerHTML =
              "<div class='card'><strong>AI Summary</strong><p>AI is unavailable right now.</p><p class='muted'>Error: " +
              chrome.runtime.lastError.message +
              "</p></div>";
            return;
          }

          if (!response || response.ok === false) {
            const errText =
              response && response.error
                ? response.error
                : "AI explanation is currently unavailable.";
            aiSummaryEl.innerHTML =
              "<div class='card'><strong>AI Summary</strong><p>AI is unavailable right now.</p><p class='muted'>Error: " +
              errText +
              "</p></div>";
            return;
          }

          const text =
            response && response.text
              ? response.text
              : "AI explanation is currently unavailable.";

          renderAiSummary(text);
        }
      );
    } catch (e) {
      aiSummaryEl.innerHTML =
        "<div class='card'><strong>AI Summary</strong><p>AI is unavailable right now.</p><p class='muted'>Error: " +
        e.message +
        "</p></div>";
    }
  }

  function renderAiSummary(rawText) {
    aiSummaryEl.innerHTML = "";

    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("strong");
    title.textContent = "AI Summary";
    card.appendChild(title);

    let parsed = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch (e) {
      parsed = null;
    }

    if (!parsed || typeof parsed !== "object") {
      const fallback = document.createElement("p");
      fallback.textContent = rawText || "AI explanation is currently unavailable.";
      card.appendChild(fallback);
      aiSummaryEl.appendChild(card);
      return;
    }

    if (parsed.error) {
      const err = document.createElement("p");
      err.textContent = parsed.error;
      card.appendChild(err);
      aiSummaryEl.appendChild(card);
      return;
    }

    if (parsed.why_the_page_feels_slow) {
      const summary = document.createElement("p");
      summary.textContent = parsed.why_the_page_feels_slow;
      card.appendChild(summary);
    }

    if (Array.isArray(parsed.main_problems) && parsed.main_problems.length) {
      const label = document.createElement("strong");
      label.textContent = "Top issues";
      card.appendChild(label);

      const list = document.createElement("ul");
      parsed.main_problems.forEach(item => {
        const li = document.createElement("li");
        const impact =
          item && item.user_impact
            ? String(item.user_impact).toUpperCase()
            : "UNKNOWN";
        const issue = item && item.issue ? item.issue : "Issue";
        const reason =
          item && item.plain_english_reason ? item.plain_english_reason : "";
        li.textContent = `${issue}: ${reason} (Impact: ${impact})`;
        list.appendChild(li);
      });
      card.appendChild(list);
    }

    if (
      Array.isArray(parsed.what_to_fix_first) &&
      parsed.what_to_fix_first.length
    ) {
      const label = document.createElement("strong");
      label.textContent = "Fix first";
      card.appendChild(label);

      const first = parsed.what_to_fix_first[0];
      const p = document.createElement("p");
      const issue = first && first.issue ? first.issue : "Top priority";
      const why =
        first && first.why_this_matters_most
          ? first.why_this_matters_most
          : "";
      p.textContent = `${issue}: ${why}`;
      card.appendChild(p);
    }

    if (Array.isArray(parsed.quick_wins) && parsed.quick_wins.length) {
      const label = document.createElement("strong");
      label.textContent = "Quick wins";
      card.appendChild(label);

      const list = document.createElement("ul");
      parsed.quick_wins.forEach(item => {
        const li = document.createElement("li");
        li.textContent = String(item);
        list.appendChild(li);
      });
      card.appendChild(list);
    }

    aiSummaryEl.appendChild(card);
  }
});
