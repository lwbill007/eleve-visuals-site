import { talentSchema } from "@/lib/creative-applications";
import { handleFormSubmit } from "@/lib/submit-handler";

export async function POST(request: Request) {
  return handleFormSubmit({ request, route: "submit:talent", conversionType: "talent", schema: talentSchema, confirmVisitor: true });
}
