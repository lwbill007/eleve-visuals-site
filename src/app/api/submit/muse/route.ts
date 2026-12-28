import { museSchema } from "@/lib/creative-applications";
import { handleFormSubmit } from "@/lib/submit-handler";

export async function POST(request: Request) {
  return handleFormSubmit({ request, route: "submit:muse", conversionType: "muse", schema: museSchema, confirmVisitor: true });
}
