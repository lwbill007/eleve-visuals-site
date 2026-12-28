import { revalidatePath } from "next/cache";

export function revalidateHomepage() {
  revalidatePath("/");
}

export function revalidatePortfolioPages(slug?: string) {
  revalidatePath("/");
  revalidatePath("/portfolio");
  if (slug) revalidatePath(`/portfolio/${slug}`);
}

export function revalidateSessionPages(slug?: string) {
  revalidatePath("/");
  revalidatePath("/originals");
  revalidatePath("/originals/sessions");
  revalidatePath("/casting");
  revalidatePath("/alumni");
  if (slug) revalidatePath(`/originals/${slug}`);
}

/** Revalidate cast profile and alumni surfaces after cast mutations. */
export function revalidateCastPages(castSlug?: string) {
  revalidatePath("/alumni");
  revalidatePath("/originals/sessions");
  if (castSlug) revalidatePath(`/talent/${castSlug}`);
}

export function revalidateOriginalsPages() {
  revalidatePath("/talent/[slug]", "page");
  revalidatePath("/alumni");
  revalidatePath("/");
  revalidatePath("/originals");
  revalidatePath("/originals/[slug]", "page");
  revalidatePath("/casting");
  revalidatePath("/casting/[slug]", "page");
}

export function revalidateServicesPages() {
  revalidatePath("/");
  revalidatePath("/services");
}

export function revalidateSiteLayout() {
  revalidatePath("/", "layout");
}

export function revalidateAboutPage() {
  revalidatePath("/about");
  // Homepage founder section reads live About content.
  revalidatePath("/");
}

export function revalidateExperiencePage() {
  revalidatePath("/experience");
}

export function revalidateContactPage() {
  revalidatePath("/contact");
}

export function revalidateBookPage() {
  revalidatePath("/book");
}

const CONTENT_KEY_REVALIDATORS: Record<string, () => void> = {
  hero: revalidateHomepage,
  homepage: revalidateHomepage,
  originals: revalidateOriginalsPages,
  brandStory: revalidateHomepage,
  siteConfig: revalidateSiteLayout,
  navigation: revalidateSiteLayout,
  about: revalidateAboutPage,
  experience: revalidateExperiencePage,
  contactPage: revalidateContactPage,
  servicesPage: revalidateServicesPages,
  servicesIntro: revalidateServicesPages,
  pageCopy: () => {
    revalidateHomepage();
    revalidatePortfolioPages();
    revalidateServicesPages();
    revalidateAboutPage();
    revalidateBookPage();
    revalidateSessionPages();
    revalidateExperiencePage();
  },
  bookingOptions: revalidateBookPage,
  bookingTerms: () => revalidatePath("/booking-terms"),
  faq: revalidateServicesPages,
  sessionsApplication: revalidateSessionPages,
  portfolioPage: revalidatePortfolioPages,
};

export function revalidateContentKey(key: string) {
  CONTENT_KEY_REVALIDATORS[key]?.();
}
