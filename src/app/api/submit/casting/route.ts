import { castingSchema } from "@/lib/creative-applications";
import { getProductions } from "@/lib/content";
import { isCastingOpen } from "@/lib/productions";
import { handleFormSubmit } from "@/lib/submit-handler";

export async function POST(request: Request) {
  // Read fresh, not from the page cache: a call that closed a second ago must not accept applications.
  const productions = await getProductions();
  const find = (slug: string) => productions.find((p) => p.slug === slug && isCastingOpen(p));
  const schema = castingSchema
    .superRefine((data, ctx) => {
      const production = find(data.productionSlug);
      if (!production) ctx.addIssue({ code: "custom", path: ["roleId"], message: "This casting call has closed" });
      else if (!production.casting.roles.some((r) => r.id === data.roleId)) ctx.addIssue({ code: "custom", path: ["roleId"], message: "Choose a role from the list" });
    })
    .transform((data) => {
      const production = find(data.productionSlug);
      return { ...data, production: production?.title ?? "", role: production?.casting.roles.find((r) => r.id === data.roleId)?.title ?? "" };
    });
  return handleFormSubmit({ request, route: "submit:casting", conversionType: "casting", schema, confirmVisitor: true });
}
