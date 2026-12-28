/** Every admin page, once. The sidebar, page titles and the jump box all read this list. */

export type AdminPage = {
  label: string;
  href: string;
  /** Extra words the jump box should match. */
  also?: string;
};

export type AdminNavSection = { label: string; items: AdminPage[] };

export const ADMIN_HOME: AdminPage = { label: "Home", href: "/admin", also: "today dashboard" };

export const ADMIN_NAV: AdminNavSection[] = [
  {
    label: "Clients",
    items: [
      { label: "Inbox", href: "/admin/submissions", also: "messages contact submissions" },
      { label: "Bookings", href: "/admin/submissions?type=booking", also: "inquiries projects" },
      { label: "Pipeline", href: "/admin/pipeline", also: "board stages" },
      { label: "Clients", href: "/admin/crm", also: "people contacts crm" },
      { label: "Payments", href: "/admin/financial", also: "money deposits revenue stripe" },
      { label: "Galleries", href: "/admin/galleries", also: "delivery photos download" },
      { label: "Email", href: "/admin/email", also: "send write" },
    ],
  },
  {
    label: "Originals",
    items: [
      { label: "Productions", href: "/admin/originals", also: "originals films roles credits" },
      { label: "Sessions volumes", href: "/admin/sessions", also: "cinema noir back when cast" },
      { label: "Sessions applications", href: "/admin/applications", also: "apply volume" },
    ],
  },
  {
    label: "Talent",
    items: [
      { label: "Casting", href: "/admin/casting", also: "roles board shortlist invitations" },
      { label: "People", href: "/admin/casting/people", also: "talent network applications crew actors models search" },
      { label: "Muse", href: "/admin/submissions?type=muse", also: "applications program" },
    ],
  },
  {
    label: "Website",
    items: [
      { label: "Portfolio", href: "/admin/portfolio", also: "work projects photos" },
      { label: "Pages", href: "/admin/pages", also: "edit words text" },
      { label: "Seasonal", href: "/admin/seasonal", also: "campaigns holiday" },
      { label: "Media", href: "/admin/media", also: "photos files upload library" },
      { label: "Visitors", href: "/admin/analytics", also: "analytics traffic views" },
    ],
  },
  {
    label: "Setup",
    items: [
      { label: "Notifications", href: "/admin/notifications", also: "alerts push digest" },
      { label: "Settings", href: "/admin/settings", also: "menu footer logo social colours" },
    ],
  },
];

/** The website page editors, listed on /admin/pages. */
export const ADMIN_PAGE_EDITORS: (AdminPage & { desc: string; view?: string })[] = [
  { label: "Homepage", href: "/admin/homepage", desc: "Main photo, opening words, order of sections", view: "/" },
  { label: "Services", href: "/admin/services", desc: "What you offer and the words for each", view: "/services" },
  { label: "About", href: "/admin/about", desc: "Your story, portrait and how you work", view: "/about" },
  { label: "Client experience", href: "/admin/experience", desc: "What happens from inquiry to delivery", view: "/experience" },
  { label: "Booking form", href: "/admin/booking", desc: "Choices and wording on the inquiry form", view: "/book" },
  { label: "Contact page", href: "/admin/contact", desc: "Contact wording and message topics", view: "/contact" },
  { label: "Reviews", href: "/admin/testimonials", desc: "Client quotes shown on the site" },
  { label: "Other wording", href: "/admin/content", desc: "Questions and answers, booking terms, shared text" },
];

export const ADMIN_PAGES: (AdminPage & { section: string })[] = [
  { ...ADMIN_HOME, section: "" },
  ...ADMIN_NAV.flatMap((s) => s.items.map((item) => ({ ...item, section: s.label }))),
  ...ADMIN_PAGE_EDITORS.map(({ label, href, desc }) => ({ label, href, also: desc, section: "Pages" })),
];

/** The page for an address. A filtered inbox (`?type=booking`) wins over the plain inbox. */
export function findAdminPage(pathname: string, search = "") {
  const current = new URLSearchParams(search);
  const path = pathname.replace(/^\/admin\/bookings(\/.*)?$/, "/admin/submissions");
  if (path !== pathname) current.set("type", "booking");
  return ADMIN_PAGES.filter(({ href }) => {
    const [base, query] = href.split("?");
    if (base === "/admin" ? path !== base : path !== base && !path.startsWith(`${base}/`)) return false;
    return [...new URLSearchParams(query)].every(([k, v]) => current.get(k) === v);
  }).sort((a, b) => b.href.length - a.href.length)[0];
}
