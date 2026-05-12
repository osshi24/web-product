import type { Config } from "tailwindcss";

const config: Config = {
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
        canvas: "#010102",
        "surface-1": "#0f1011",
        "surface-2": "#141516",
        "surface-3": "#1a1b1c",
        hairline: "#242527",
        primary: "#5e6ad2",
        "primary-hover": "#6e7ae0",
        "primary-focus": "rgba(94,106,210,0.4)",
        ink: "#f7f8f8",
        "ink-subtle": "#b4b6bc",
        "ink-tertiary": "#62666d",
        "ink-muted": "#3d4045",
        success: "#27a644",
        "success-subtle": "rgba(39,166,68,0.15)",
        "danger": "#f43f5e",
        "danger-subtle": "rgba(244,63,94,0.15)",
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
        "body-lg": ["16px", { lineHeight: "24px", letterSpacing: "0px" }],
        "body": ["14px", { lineHeight: "20px", letterSpacing: "0px" }],
        "body-sm": ["13px", { lineHeight: "20px", letterSpacing: "0px" }],
        "eyebrow": ["11px", { lineHeight: "16px", letterSpacing: "0.08em" }],
        "caption": ["12px", { lineHeight: "16px", letterSpacing: "0px" }],
      },
    },
  },
  plugins: [],
};

export default config;
