chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "AI_EXPLAIN") {
    fetch("https://ai-proxy-edge.vercel.app/api/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        prompt: buildPrompt(msg.payload)
      })
    })
      .then(async res => {
        const status = res.status;
        const rawText = await res.text();
        console.log("frome any where",res)

        let data = null;
        try {
          data = rawText ? JSON.parse(rawText) : null;
        } catch (e) {
          return sendResponse({
            ok: false,
            error:
              "Invalid JSON response from AI service. Status " +
              status +
              ". Body: " +
              rawText.slice(0, 200)
          });
        }

        if (!res.ok) {
          return sendResponse({
            ok: false,
            error:
              (data && data.error ? data.error : "AI request failed.") +
              " (Status " +
              status +
              ")"
          });
        }

        return sendResponse({
          ok: true,
          text: data && data.text ? data.text : ""
        });
      })
      .catch(e =>
        sendResponse({
          ok: false,
          error: e && e.message ? e.message : "Network error."
        })
      );

    return true; 
  }
});

function buildPrompt(summary) {
  return `
You are a senior web performance engineer.

Your job:
Explain why the page feels slow to a real user and what should be fixed first.

IMPORTANT RULES (MUST FOLLOW):
- Return ONLY valid JSON
- Do NOT include markdown, comments, or extra text
- Do NOT explain outside the JSON
- If you break these rules, the response is unusable

JSON FORMAT (exact keys, no extras):
{
  "why_the_page_feels_slow": string,
  "main_problems": [
    {
      "issue": string,
      "plain_english_reason": string,
      "user_impact": "low" | "medium" | "high"
    }
  ],
  "what_to_fix_first": [
    {
      "issue": string,
      "why_this_matters_most": string
    }
  ],
  "quick_wins": string[]
}

Detected issues:
${summary.issues
  .map(i => `- ${i.title}: ${i.explanation}`)
  .join("\n")}

Guidelines:
- Use simple, clear English
- Focus on what the user actually feels
- Prioritize loading, interactivity, and visual stability
- Be direct and practical
`;
}
