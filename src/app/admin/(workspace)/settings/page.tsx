"use client";

import { linesToNav, navToLines } from "@/lib/navigation";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  AdminField,
  AdminInput,
  ImageUpload,
  SaveBar,
  StringListEditor,
} from "@/components/admin/AdminForm";
import { WorkspaceChrome } from "@/components/admin/os/WorkspaceFrame";
import { adminFetch } from "@/lib/admin-fetch";
import { saveAdminContent } from "@/lib/admin-save";
import { DEFAULT_BRAND_COLORS, DEFAULT_NAVIGATION, DEFAULT_SITE_CONFIG } from "@/lib/defaults";
import type { BrandColors, NavigationConfig, SiteConfig } from "@/lib/types";

function DomainSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border border-stone/30 p-6">
      <h2 className="mb-6 font-display text-xl text-cream">{title}</h2>
      {children}
    </section>
  );
}

export default function AdminSettingsPage() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [navigation, setNavigation] = useState<NavigationConfig>(DEFAULT_NAVIGATION);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    adminFetch("/api/admin/content")
      .then((r) => r.json())
      .then((items: { key: string; value: unknown }[]) => {
        for (const item of items) {
          if (item.key === "siteConfig") {
            const merged = {
              ...DEFAULT_SITE_CONFIG,
              ...(item.value as SiteConfig),
              brandColors: {
                ...DEFAULT_BRAND_COLORS,
                ...((item.value as SiteConfig).brandColors ?? {}),
              },
            };
            setSiteConfig(merged);
          }
          if (item.key === "navigation")
            setNavigation({ ...DEFAULT_NAVIGATION, ...(item.value as NavigationConfig) });
        }
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    const results = await Promise.all([
      saveAdminContent("siteConfig", siteConfig),
      saveAdminContent("navigation", navigation),
    ]);
    setMessage(results.every(Boolean) ? "Settings saved." : "Save failed.");
    setSaving(false);
  }

  return (
    <AdminShell title="Settings">
      <WorkspaceChrome
        title="Settings"
        description="Your site name, contact details, logo, colours and menu."
      >

        <div className="space-y-10">
          <DomainSection id="organization" title="Site and contact details">
            <div className="grid gap-4 md:grid-cols-2">
              <AdminField label="Site Name">
                <AdminInput
                  value={siteConfig.name}
                  onChange={(e) => setSiteConfig({ ...siteConfig, name: e.target.value })}
                />
              </AdminField>
              <AdminField label="Creator Name">
                <AdminInput
                  value={siteConfig.creator}
                  onChange={(e) => setSiteConfig({ ...siteConfig, creator: e.target.value })}
                />
              </AdminField>
              <div>
                <AdminField label="Verified Public Email">
                  <AdminInput
                    type="email"
                    value={siteConfig.email}
                    onChange={(e) => setSiteConfig({ ...siteConfig, email: e.target.value })}
                    placeholder="hello@your-controlled-domain.com"
                  />
                </AdminField>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Use only an inbox and domain ÉLEVÉ controls. Leave blank to hide the address and
                  route inquiries through the contact forms. The legacy elevevisuals.com domain is
                  intentionally blocked because it belongs to another company.
                </p>
              </div>
              <AdminField label="Phone">
                <AdminInput
                  value={siteConfig.phone}
                  onChange={(e) => setSiteConfig({ ...siteConfig, phone: e.target.value })}
                />
              </AdminField>
              <AdminField label="Business Hours">
                <AdminInput
                  value={siteConfig.businessHours}
                  onChange={(e) => setSiteConfig({ ...siteConfig, businessHours: e.target.value })}
                />
              </AdminField>
              <AdminField label="Response Time">
                <AdminInput
                  value={siteConfig.responseTime}
                  onChange={(e) => setSiteConfig({ ...siteConfig, responseTime: e.target.value })}
                />
              </AdminField>
              <AdminField label="Instagram Handle">
                <AdminInput
                  value={siteConfig.instagram}
                  onChange={(e) => setSiteConfig({ ...siteConfig, instagram: e.target.value })}
                />
              </AdminField>
              <AdminField label="Instagram URL">
                <AdminInput
                  value={siteConfig.instagramUrl}
                  onChange={(e) => setSiteConfig({ ...siteConfig, instagramUrl: e.target.value })}
                />
              </AdminField>
              <AdminField label="TikTok Handle">
                <AdminInput
                  value={siteConfig.tiktok}
                  onChange={(e) => setSiteConfig({ ...siteConfig, tiktok: e.target.value })}
                />
              </AdminField>
              <AdminField label="TikTok URL">
                <AdminInput
                  value={siteConfig.tiktokUrl}
                  onChange={(e) => setSiteConfig({ ...siteConfig, tiktokUrl: e.target.value })}
                />
              </AdminField>
            </div>
          </DomainSection>

          <DomainSection id="branding" title="Search, logo and colours">
            <div className="space-y-10">
              <div>
                <h3 className="mb-4 text-sm text-cream">SEO & Assets</h3>
                <div className="grid gap-6 lg:grid-cols-2">
                  <AdminField label="Default SEO Title">
                    <AdminInput
                      value={siteConfig.seoTitle}
                      onChange={(e) => setSiteConfig({ ...siteConfig, seoTitle: e.target.value })}
                    />
                  </AdminField>
                  <AdminField label="Copyright">
                    <AdminInput
                      value={siteConfig.copyrightText}
                      onChange={(e) =>
                        setSiteConfig({ ...siteConfig, copyrightText: e.target.value })
                      }
                    />
                  </AdminField>
                  <div className="lg:col-span-2">
                    <AdminField label="SEO Description">
                      <AdminInput
                        value={siteConfig.seoDescription}
                        onChange={(e) =>
                          setSiteConfig({ ...siteConfig, seoDescription: e.target.value })
                        }
                      />
                    </AdminField>
                  </div>
                  <ImageUpload
                    label="Logo"
                    value={siteConfig.logo}
                    onChange={(url) => setSiteConfig({ ...siteConfig, logo: url })}
                  />
                  <ImageUpload
                    label="Favicon"
                    value={siteConfig.favicon}
                    onChange={(url) => setSiteConfig({ ...siteConfig, favicon: url })}
                  />
                  <ImageUpload
                    label="Open Graph Image"
                    value={siteConfig.ogImage}
                    onChange={(url) => setSiteConfig({ ...siteConfig, ogImage: url })}
                  />
                  <AdminField label="Google Analytics ID" hint="e.g. G-XXXXXXXXXX">
                    <AdminInput
                      value={siteConfig.googleAnalyticsId}
                      onChange={(e) =>
                        setSiteConfig({ ...siteConfig, googleAnalyticsId: e.target.value })
                      }
                    />
                  </AdminField>
                </div>
              </div>

              <div>
                <h3 className="mb-4 text-sm text-cream">Brand Colors</h3>
                <p className="mb-6 text-sm text-fog">
                  Overrides site-wide CSS color variables. Use hex values (e.g. #b8a88a).
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(Object.keys(DEFAULT_BRAND_COLORS) as (keyof BrandColors)[]).map((key) => (
                    <AdminField key={key} label={key.replace(/([A-Z])/g, " $1")}>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={siteConfig.brandColors[key]}
                          onChange={(e) =>
                            setSiteConfig({
                              ...siteConfig,
                              brandColors: { ...siteConfig.brandColors, [key]: e.target.value },
                            })
                          }
                          className="h-12 w-14! shrink-0 cursor-pointer p-1! border border-stone/40 bg-charcoal"
                          aria-label={`${key} color picker`}
                        />
                        <AdminInput
                          value={siteConfig.brandColors[key]}
                          onChange={(e) =>
                            setSiteConfig({
                              ...siteConfig,
                              brandColors: { ...siteConfig.brandColors, [key]: e.target.value },
                            })
                          }
                        />
                      </div>
                    </AdminField>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-4 text-sm text-cream">Navigation & Footer</h3>
                <StringListEditor
                  label="Main navigation links (label|href per line; start a line with - to put it under the one above)"
                  items={navToLines(navigation.navLinks)}
                  onChange={(lines) =>
                    setNavigation({
                      ...navigation,
                      navLinks: linesToNav(lines),
                    })
                  }
                />
                <div className="mt-6">
                  <StringListEditor
                    label="Footer links (label|href per line; start a line with - to put it under the one above)"
                    items={navToLines(navigation.footerLinks)}
                    onChange={(lines) =>
                      setNavigation({
                        ...navigation,
                        footerLinks: linesToNav(lines),
                      })
                    }
                  />
                </div>
                <div className="mt-6">
                  <AdminField label="Footer Text">
                    <AdminInput
                      value={navigation.footerText}
                      onChange={(e) => setNavigation({ ...navigation, footerText: e.target.value })}
                    />
                  </AdminField>
                </div>
              </div>
            </div>
          </DomainSection>
        </div>

        <SaveBar onSave={handleSave} saving={saving} message={message} />
      </WorkspaceChrome>
    </AdminShell>
  );
}
