import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    screens: {
      xs: "480px",
      sm: "768px",
      md: "1024px",
      lg: "1280px",
      xl: "1440px",
    },
    extend: {
      colors: {
        // Surfaces — plain CSS vars (no opacity modifier needed)
        canvas:      "var(--canvas)",
        "surface-1": "var(--surface-1)",
        "surface-2": "var(--surface-2)",
        "surface-3": "var(--surface-3)",
        hairline:    "var(--hairline)",

        // Ink — plain CSS vars
        ink:            "var(--ink)",
        "ink-subtle":   "var(--ink-subtle)",
        "ink-tertiary": "var(--ink-tertiary)",
        "ink-muted":    "var(--ink-muted)",

        // Semantic — RGB channels: supports bg-primary/10 opacity modifier
        primary:         "rgb(var(--primary) / <alpha-value>)",
        "primary-hover": "rgb(var(--primary-hover) / <alpha-value>)",
        "primary-focus": "rgb(var(--primary) / 0.4)",
        success:         "rgb(var(--success) / <alpha-value>)",
        "success-subtle":"rgb(var(--success) / 0.15)",
        danger:          "rgb(var(--danger) / <alpha-value>)",
        "danger-subtle": "rgb(var(--danger) / 0.15)",
      },
      spacing: {
        xxs: "4px",
        xs: "8px",
        sm: "12px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        "2xl": "48px",
        "3xl": "64px",
        section: "96px",
      },
      borderRadius: {
        xs: "4px",
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
        pill: "9999px",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      fontSize: {
        "display-xl": ["80px", { lineHeight: "88px", letterSpacing: "-3.0px" }],
        "display-lg": ["56px", { lineHeight: "64px", letterSpacing: "-2.0px" }],
        "display-md": ["40px", { lineHeight: "48px", letterSpacing: "-1.5px" }],
        "display-sm": ["32px", { lineHeight: "40px", letterSpacing: "-0.75px" }],
        "heading-lg": ["24px", { lineHeight: "32px", letterSpacing: "-0.5px" }],
        "heading-md": ["20px", { lineHeight: "28px", letterSpacing: "-0.25px" }],
        "heading-sm": ["18px", { lineHeight: "24px", letterSpacing: "-0.1px" }],
        "body-lg":    ["16px", { lineHeight: "24px", letterSpacing: "0px" }],
        "body":       ["14px", { lineHeight: "20px", letterSpacing: "0px" }],
        "body-sm":    ["13px", { lineHeight: "20px", letterSpacing: "0px" }],
        "eyebrow":    ["11px", { lineHeight: "16px", letterSpacing: "0.08em" }],
        "caption":    ["12px", { lineHeight: "16px", letterSpacing: "0px" }],
      },
    },
  },
  plugins: [],
};

export default config;
