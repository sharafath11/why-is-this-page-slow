export function collectPerformanceData() {
  const resources = performance.getEntriesByType("resource");

  let totalJS = 0;
  let totalCSS = 0;

  resources.forEach(r => {
    if (r.initiatorType === "script") totalJS += r.transferSize || 0;
    if (r.initiatorType === "link") totalCSS += r.transferSize || 0;
  });

  return {
    domNodes: document.getElementsByTagName("*").length,
    totalJS,
    totalCSS,
    resourceCount: resources.length
  };
}
