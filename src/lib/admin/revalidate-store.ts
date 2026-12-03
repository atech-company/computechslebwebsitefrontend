import "server-only";

import { revalidatePath } from "next/cache";

export function revalidateStorefront() {
  revalidatePath("/en", "layout");
  revalidatePath("/ar", "layout");
}
