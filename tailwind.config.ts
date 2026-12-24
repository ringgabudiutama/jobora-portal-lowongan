import type { Config } from "tailwindcss";

// Token Jobora — diambil dari logo: gear biru kobalt + wordmark oranye.
// kobalt = papan pengumuman, oranye = stabilo, tinta = teks, kertas = latar.
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        kobalt: {
          50: "#EDF3FC",
          100: "#D6E3F7",
          200: "#AFC7EE",
          300: "#7EA3E0",
          400: "#3F74CB",
          500: "#1A5BBF",
          600: "#034EAD",
          700: "#033F8C",
          800: "#06306A",
          900: "#0A2450",
        },
        oranye: {
          50: "#FFF3EA",
          100: "#FFE3CF",
          200: "#FFC9A3",
          300: "#FFAD78",
          400: "#FF914D",
          500: "#F2742B",
          600: "#C9561A",
        },
        tinta: {
          DEFAULT: "#0E1B3D",
          700: "#2A3757",
          500: "#56627D",
          400: "#7C879E",
          300: "#A9B2C4",
        },
        kertas: {
          DEFAULT: "#F3F5F9",
          dark: "#E7EBF2",
        },
        garis: "#D7DDE8",
        // alias supaya kelas lama tetap berfungsi
        brand: {
          50: "#EDF3FC",
          100: "#D6E3F7",
          200: "#AFC7EE",
          300: "#7EA3E0",
          400: "#3F74CB",
          500: "#1A5BBF",
          600: "#034EAD",
          700: "#033F8C",
          800: "#06306A",
          900: "#0A2450",
        },
        navy: {
          700: "#2A3757",
          800: "#152446",
          900: "#0E1B3D",
          950: "#0A142E",
        },
        accent: {
          50: "#FFF3EA",
          400: "#FF914D",
          500: "#F2742B",
          600: "#C9561A",
        },
        ink: {
          50: "#F3F5F9",
          100: "#E7EBF2",
          200: "#D7DDE8",
          300: "#A9B2C4",
          400: "#7C879E",
          500: "#56627D",
          600: "#445071",
          700: "#2A3757",
          800: "#1B2849",
          900: "#0E1B3D",
        },
      },
      fontFamily: {
        display: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(14,27,61,0.04)",
        "card-hover": "0 10px 30px -12px rgba(14,27,61,0.25)",
        kertas: "0 1px 1px rgba(10,20,46,0.12), 0 14px 28px -10px rgba(10,20,46,0.55)",
      },
      borderRadius: {
        xl2: "0.75rem",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        tempel: {
          "0%": { opacity: "0", transform: "translateY(-28px) rotate(var(--r)) scale(1.04)" },
          "70%": { opacity: "1", transform: "translateY(3px) rotate(var(--r)) scale(1)" },
          "100%": { opacity: "1", transform: "translateY(0) rotate(var(--r)) scale(1)" },
        },
      },
      animation: {
        marquee: "marquee 40s linear infinite",
        tempel: "tempel 0.7s cubic-bezier(.2,.8,.2,1) both",
      },
    },
  },
  plugins: [],
} satisfies Config;
