import { collectPerformanceData } from "./collect.js";
import { rules } from "./rules.js";

export function analyze() {
  const data = collectPerformanceData();
  const issues = [];

  rules.forEach(rule => {
    if (rule.check(data)) {
      issues.push(rule.output(data));
    }
  });

  return issues;
}
