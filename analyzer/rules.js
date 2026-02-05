export const rules = [
  {
    id: "large-js",
    check(data) {
      return data.totalJS > 1024 * 1024;
    },
    output(data) {
      return {
        title: "Too much JavaScript blocking the page",
        explanation: `This page downloads ${Math.round(
          data.totalJS / 1024
        )} KB of JavaScript before becoming usable. This delays content rendering.`,
        fix: "Split bundles, remove unused libraries, and defer non-critical JavaScript."
      };
    }
  },
  {
    id: "huge-dom",
    check(data) {
      return data.domNodes > 1500;
    },
    output(data) {
      return {
        title: "Page has a very large DOM",
        explanation: `The page contains ${data.domNodes} DOM nodes. Large DOMs slow rendering and interactions.`,
        fix: "Reduce nested elements and remove unnecessary wrappers."
      };
    }
  }
];
