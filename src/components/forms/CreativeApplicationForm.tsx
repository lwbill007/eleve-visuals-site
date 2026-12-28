"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FormSpamFields, useFormSpam } from "@/components/forms/FormSpamFields";
import { SubmitButton } from "@/components/ui/Button";
import { CheckboxField, FormField, TextArea, TextInput } from "@/components/ui/Form";
import { trackConversion } from "@/lib/analytics-client";
import {
  AVAILABILITY_OPTIONS, COMPENSATION_OPTIONS, EXPERIENCE_OPTIONS, INTEREST_OPTIONS, MUSE_PATHS, TALENT_DEPARTMENTS, TRAVEL_OPTIONS,
  castingSchema, museSchema, talentSchema, type CreativeType,
} from "@/lib/creative-applications";
import { cn } from "@/lib/utils";

type Value = string | string[] | boolean;
type Values = Record<string, Value>;
interface Field {
  name: string;
  label: string;
  kind: "text" | "email" | "tel" | "url" | "area" | "select" | "roles" | "checks" | "roleChecks" | "agree";
  required?: boolean;
  hint?: string;
  options?: string[];
  auto?: string;
  wide?: boolean;
}
interface Group { title: string; note?: string; fields: Field[] }

const PERSON: Field[] = [
  { name: "fullName", label: "Full name", kind: "text", required: true, auto: "name" },
  { name: "email", label: "Email", kind: "email", required: true, auto: "email" },
  { name: "phone", label: "Phone", kind: "tel", required: true, auto: "tel" },
  { name: "location", label: "City and state", kind: "text", required: true, auto: "address-level2" },
];
const LINKS: Field[] = [
  { name: "portfolioLink", label: "Portfolio or website", kind: "url", hint: "Full link, starting with https://" },
  { name: "reelLink", label: "Demo reel or sample", kind: "url", hint: "YouTube, Vimeo, SoundCloud or similar" },
  { name: "photosLink", label: "Headshots or examples", kind: "url", hint: "A Google Drive, Dropbox or iCloud link we can open" },
  { name: "instagram", label: "Instagram handle", kind: "text", hint: "Such as @name" },
];
const ADULT: Field = { name: "adultConfirmed", label: "I am 18 or older.", kind: "agree", required: true };
const LINK_NOTE = "Add at least one link, or your Instagram handle, so we can see your work.";

const GROUPS: Record<CreativeType, Group[]> = {
  talent: [
    { title: "About you", fields: [...PERSON, { name: "travel", label: "How far can you travel?", kind: "select", options: TRAVEL_OPTIONS, required: true }] },
    {
      title: "What you do",
      fields: [
        { name: "primaryRole", label: "Main role", kind: "roles", required: true },
        { name: "experienceLevel", label: "Experience", kind: "select", options: EXPERIENCE_OPTIONS, required: true },
        { name: "secondaryRoles", label: "Other roles, up to five", kind: "roleChecks", wide: true },
        { name: "skills", label: "Relevant skills", kind: "area", hint: "Languages, instruments, movement, software, equipment you own", wide: true },
      ],
    },
    { title: "Your work", note: LINK_NOTE, fields: LINKS },
    {
      title: "Working together",
      fields: [
        { name: "availability", label: "When are you usually free?", kind: "checks", options: AVAILABILITY_OPTIONS, required: true },
        { name: "compensation", label: "Pay preference", kind: "select", options: COMPENSATION_OPTIONS, required: true },
        { name: "interests", label: "Productions you want to work on", kind: "checks", options: INTEREST_OPTIONS, wide: true },
        { name: "about", label: "Anything else we should know?", kind: "area", wide: true },
      ],
    },
    {
      title: "Before you send",
      fields: [
        { ...ADULT, wide: true },
        { name: "contactConsent", label: "ÉLEVÉ may keep this information and contact me about future casting.", kind: "agree", required: true, wide: true },
        { name: "noGuarantee", label: "I understand that applying is free and does not guarantee placement.", kind: "agree", required: true, wide: true },
      ],
    },
  ],
  casting: [
    { title: "The role", fields: [{ name: "roleId", label: "Role", kind: "select", required: true, wide: true }] },
    { title: "About you", fields: PERSON },
    { title: "Your work", note: LINK_NOTE, fields: LINKS },
    {
      title: "Your application",
      fields: [
        { name: "whyRole", label: "Why this role?", kind: "area", required: true, wide: true },
        { name: "availabilityNote", label: "When are you available?", kind: "area", required: true, wide: true },
      ],
    },
    {
      title: "Before you send",
      fields: [
        { ...ADULT, wide: true },
        { name: "noGuarantee", label: "I understand that applying is free and does not guarantee a role.", kind: "agree", required: true, wide: true },
      ],
    },
  ],
  muse: [
    { title: "About you", fields: PERSON },
    {
      title: "What you want to build",
      fields: [
        { name: "path", label: "I am applying as", kind: "select", options: MUSE_PATHS, required: true },
        { name: "discipline", label: "What do you do?", kind: "text", hint: "Model, dancer, musician, painter and so on", required: true },
        { name: "objective", label: "What would you like us to make together over time?", kind: "area", required: true, wide: true },
        { name: "availability", label: "When are you usually free?", kind: "checks", options: AVAILABILITY_OPTIONS, required: true, wide: true },
      ],
    },
    { title: "Your work", note: LINK_NOTE, fields: LINKS },
    {
      title: "Before you send",
      fields: [
        { ...ADULT, wide: true },
        { name: "noGuarantee", label: "I understand that the program is selective, and that being a Muse does not guarantee casting in a production.", kind: "agree", required: true, wide: true },
      ],
    },
  ],
};

const SCHEMAS = { talent: talentSchema, casting: castingSchema, muse: museSchema };
const DONE: Record<CreativeType, { title: string; body: string; next: { href: string; label: string } }> = {
  talent: { title: "You applied to the talent network.", body: "We review every application personally. If you are a fit for a future production, we will contact you by email.", next: { href: "/casting", label: "See open casting" } },
  casting: { title: "Your casting application is in.", body: "We review every application personally. If we would like to move forward, we will contact you by email.", next: { href: "/talent/apply", label: "Join the talent network too" } },
  muse: { title: "Your Muse application is in.", body: "The program is selective, and we review every application personally. If we would like to talk, we will contact you by email.", next: { href: "/originals", label: "See ÉLEVÉ Originals" } },
};

const blank = (field: Field): Value => (field.kind === "agree" ? false : field.kind === "checks" || field.kind === "roleChecks" ? [] : "");

export function CreativeApplicationForm({ type, productionSlug, roles = [], initialRole = "" }: {
  type: CreativeType;
  productionSlug?: string;
  roles?: { id: string; title: string }[];
  initialRole?: string;
}) {
  const groups = GROUPS[type];
  const [values, setValues] = useState<Values>(() => ({
    ...Object.fromEntries(groups.flatMap((g) => g.fields).map((f) => [f.name, blank(f)])),
    ...(type === "casting" ? { roleId: roles.some((r) => r.id === initialRole) ? initialRole : roles.length === 1 ? roles[0].id : "" } : {}),
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const idempotencyKey = useRef("");
  const doneRef = useRef<HTMLHeadingElement>(null);
  const spam = useFormSpam();

  useEffect(() => { idempotencyKey.current = crypto.randomUUID(); }, []);
  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);

  function set(name: string, value: Value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setFormError("");
  }

  function showErrors(details: Record<string, string[] | undefined>) {
    const next = Object.fromEntries(Object.entries(details).flatMap(([k, m]) => (m?.[0] ? [[k, m[0]]] : [])));
    setErrors(next);
    const first = groups.flatMap((g) => g.fields).find((f) => next[f.name]);
    setFormError(first ? "Some answers need another look. They are marked above." : "Your application could not be sent. Please try again.");
    if (first) requestAnimationFrame(() => document.getElementById(first.name)?.focus());
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!spam.canSubmit()) return;
    const payload = { ...values, ...(productionSlug ? { productionSlug } : {}) };
    const parsed = SCHEMAS[type].safeParse(payload);
    if (!parsed.success) return showErrors(parsed.error.flatten().fieldErrors);
    setLoading(true);
    try {
      const res = await fetch(`/api/submit/${type}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, idempotencyKey: idempotencyKey.current, ...spam.spamPayload() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (body.details) showErrors(body.details);
        else setFormError(typeof body.error === "string" ? body.error : "Your application could not be sent. Please try again.");
        return;
      }
      trackConversion(type);
      setDone(true);
    } catch {
      setFormError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    const message = DONE[type];
    return (
      <div className="border-t border-accent pt-8">
        <h2 ref={doneRef} tabIndex={-1} className="headline-lg outline-none">{message.title}</h2>
        <p className="body-lg mt-5 max-w-xl">{message.body}</p>
        <Link href={message.next.href} className="mt-6 inline-flex min-h-11 items-center text-cream underline decoration-accent underline-offset-8 hover:text-accent">{message.next.label}</Link>
      </div>
    );
  }

  function checks(field: Field, options: string[]) {
    const list = values[field.name] as string[];
    return options.map((option) => (
      <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fog">
        <input
          type="checkbox"
          checked={list.includes(option)}
          onChange={(e) => set(field.name, e.target.checked ? [...list, option] : list.filter((v) => v !== option))}
        />
        {option}
      </label>
    ));
  }

  function control(field: Field) {
    const error = errors[field.name] || undefined;
    const value = values[field.name];
    const className = field.wide || field.kind === "agree" ? "md:col-span-2" : undefined;

    if (field.kind === "agree") {
      return (
        <div key={field.name} className={className}>
          <CheckboxField name={field.name} label={field.label} checked={value as boolean} onChange={(e) => set(field.name, e.target.checked)} error={error} required />
        </div>
      );
    }
    if (field.kind === "checks" || field.kind === "roleChecks") {
      return (
        <fieldset key={field.name} id={field.name} tabIndex={-1} className={cn("outline-none", className)} aria-describedby={error ? `${field.name}-error` : undefined}>
          <legend className="text-sm text-cream-dim">{field.label}{field.required && <span className="ml-1 text-accent">*</span>}</legend>
          {field.kind === "checks" ? (
            <div className="mt-2 grid gap-x-6 sm:grid-cols-2">{checks(field, field.options ?? [])}</div>
          ) : (
            <div className="mt-2 border-t border-stone">
              {TALENT_DEPARTMENTS.map((d) => {
                const count = d.roles.filter((r) => (value as string[]).includes(r)).length;
                return (
                  <details key={d.department} className="group border-b border-stone">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between pr-1 text-sm text-cream [&::-webkit-details-marker]:hidden">
                      {d.department}
                      <span className="flex items-center gap-4 text-fog">
                        {count > 0 ? `${count} chosen` : ""}
                        <svg viewBox="0 0 10 6" className="h-1.5 w-2.5 transition-transform group-open:rotate-180" aria-hidden>
                          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" />
                        </svg>
                      </span>
                    </summary>
                    <div className="grid gap-x-6 pb-3 sm:grid-cols-2">{checks(field, d.roles)}</div>
                  </details>
                );
              })}
            </div>
          )}
          {error && <p id={`${field.name}-error`} className="field-error mt-1.5" role="alert">{error}</p>}
        </fieldset>
      );
    }
    const shared = { value: value as string, error: Boolean(error), autoComplete: field.auto };
    return (
      <FormField key={field.name} label={field.label} name={field.name} required={field.required} hint={field.hint} error={error} className={className}>
        {field.kind === "area" ? (
          <TextArea {...shared} rows={4} onChange={(e) => set(field.name, e.target.value)} />
        ) : field.kind === "select" || field.kind === "roles" ? (
          <select
            id={field.name} name={field.name} value={value as string} onChange={(e) => set(field.name, e.target.value)}
            aria-required={field.required} aria-invalid={Boolean(error)} aria-describedby={error ? `${field.name}-error` : undefined} className={cn(error && "error")}
          >
            <option value="" disabled>Choose one</option>
            {field.kind === "roles"
              ? TALENT_DEPARTMENTS.map((d) => <optgroup key={d.department} label={d.department}>{d.roles.map((r) => <option key={r} value={r}>{r}</option>)}</optgroup>)
              : field.name === "roleId"
                ? roles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)
                : field.options?.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : (
          <TextInput {...shared} type={field.kind} onChange={(e) => set(field.name, e.target.value)} />
        )}
      </FormField>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="relative max-w-4xl space-y-14">
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title} className="border-t border-stone pt-6">
          <h2 className="font-display text-3xl">{group.title}</h2>
          {group.note && <p className="mt-2 text-sm text-fog">{group.note}</p>}
          <div className="mt-6 grid gap-6 md:grid-cols-2">{group.fields.map(control)}</div>
        </section>
      ))}
      <FormSpamFields
        honeypot={spam.honeypot} onHoneypotChange={spam.setHoneypot} formLoadedAt={spam.formLoadedAt} turnstileToken={spam.turnstileToken}
        onTurnstileVerify={spam.setTurnstileToken} onTurnstileExpire={() => spam.setTurnstileToken("")}
      />
      <p className="text-sm text-fog">
        See how we use your information in our <Link href="/privacy" className="text-cream underline decoration-accent underline-offset-4">privacy policy</Link>.
      </p>
      {formError && <p className="text-sm text-red-300" role="alert">{formError}</p>}
      <SubmitButton loading={loading} disabled={!spam.canSubmit()}>Send application</SubmitButton>
    </form>
  );
}
