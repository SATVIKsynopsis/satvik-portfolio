/**
 * The "Start here" path at the top of /resources, in order. `slug` is the resource's address;
 * a step is skipped if that resource isn't published.
 */
export const START_HERE: { slug: string; step: string; why: string }[] = [
  { slug: "crafting-interpreters", step: "Read", why: "Build a small language from scratch. Free online, and no compiler background needed." },
  { slug: "compiler-explorer", step: "Explore", why: "Paste in a few lines of C and see the assembly they become. Runs in your browser." },
  { slug: "writing-a-c-compiler", step: "Build", why: "Once those make sense, write a real compiler for C, one feature at a time." },
];

/** Published blog posts with this tag are linked from /resources, oldest first. */
export const BLOG_TAG = "compilers-tracing";
