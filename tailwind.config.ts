import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1280px" },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-sans-serif", "system-ui", "sans-serif"],
        jp: ["var(--font-jp)", "sans-serif"],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        signal: {
          DEFAULT: "hsl(var(--signal))",
          foreground: "hsl(var(--signal-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        navy: {
          DEFAULT: "hsl(var(--navy) / <alpha-value>)",
          deep: "hsl(var(--navy-deep) / <alpha-value>)",
          2: "hsl(var(--navy-2) / <alpha-value>)",
        },
        electric: {
          DEFAULT: "hsl(var(--electric) / <alpha-value>)",
          deep: "hsl(var(--electric-deep) / <alpha-value>)",
        },
        ice: {
          DEFAULT: "hsl(var(--ice) / <alpha-value>)",
          2: "hsl(var(--ice-2) / <alpha-value>)",
        },
        danger: "hsl(var(--danger) / <alpha-value>)",
        sheet: "hsl(var(--sheet))",
        canvas: "hsl(var(--canvas))",
        ink: {
          DEFAULT: "hsl(var(--ink))",
          soft: "hsl(var(--ink-soft))",
          foreground: "hsl(var(--ink-foreground))",
        },
        lime: {
          DEFAULT: "hsl(var(--lime))",
          soft: "hsl(var(--lime-soft))",
          deep: "hsl(var(--lime-deep))",
        },
        forest: {
          DEFAULT: "hsl(var(--forest))",
          deep: "hsl(var(--forest-deep))",
        },
        mint: "hsl(var(--mint))",
        cream: "hsl(var(--cream))",
        moss: {
          DEFAULT: "hsl(var(--moss))",
          deep: "hsl(var(--moss-deep))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      // Radios cortos: la forma la da el corte de 17°, no la esquina redonda.
      borderRadius: {
        panel: "var(--r-panel)",
        card: "var(--r-card)",
        inner: "var(--r-inner)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 4px)",
        sm: "calc(var(--radius) - 8px)",
      },
      boxShadow: {
        soft: "none",
        float: "0 18px 50px -18px hsl(var(--navy-deep) / 0.55)",
        pop: "0 10px 28px -10px hsl(var(--navy-deep) / 0.5)",
      },
      spacing: {
        gutter: "var(--gutter)",
        header: "var(--header-h)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.18s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
