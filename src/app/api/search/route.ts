import { getSearchSuggestions } from "@/lib/woocommerce/products";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
    if (q.length < 2) return jsonOk({ products: [], categories: [] }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
    const result = await getSearchSuggestions(q);
    return jsonOk(result, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
  } catch (error) {
    return jsonError(error);
  }
}
