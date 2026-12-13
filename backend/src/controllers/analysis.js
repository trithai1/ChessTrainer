export async function requestAnalysis(req, res) {
  const maxRetries = 2;
  const timeoutMs = 5000;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch("https://chess-api.com/v1", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(req.body),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (response.ok) {
        const data =  await response.json();
        return res.status(201).json(data);
      }

      // If it's a 502/503/504 server hiccup and we have retries left, loop again
      if ([502, 503, 504].includes(response.status) && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }

      // Non-retryable HTTP error (e.g., 400 Bad Request) or out of retries
      return res.status(response.status).json({
        error: "Chess API error",
      });
    } catch (err) {
      // Retry if AbortSignal.timeout() or a temporary network error triggered
      const isTimeout = err.name === "TimeoutError" || err.name === "AbortError";
      const isNetworkError = err instanceof TypeError && err.message === "fetch failed";

      if (!isTimeout && !isNetworkError) throw err;

      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }

      return res.status(isTimeout ? 504 : 502).json({
        error: isTimeout ? "Chess API timed out" : "Chess API connection failed",
      });
    }
  }
}
