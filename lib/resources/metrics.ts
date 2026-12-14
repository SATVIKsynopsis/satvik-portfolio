// Counter names for /resources. They share the blog's metrics table, so all start with LIBRARY_PREFIX.
export const METRIC = {
  visit: "lib_visit",
  open: "lib_open",
  click: "lib_click",
  post: "lib_post",
  search: "lib_search",
  noResults: "lib_no_results",
  source: "lib_source",
  country: "lib_country",
  device: "lib_device",
} as const;

/** Where a link to the original sits; the keys are the data-track-from values. */
export const CLICK_PLACES: Record<string, string> = { "start-here": "Start here box", card: "Resource card", page: "Resource’s own page" };
