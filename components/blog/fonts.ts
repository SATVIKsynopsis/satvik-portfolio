import { JetBrains_Mono, Source_Serif_4 } from "next/font/google";

const serif = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

/** Font CSS variables for the blog. Also applied to portals rendered outside the layout. */
export const blogFontVars = `${serif.variable} ${mono.variable}`;
