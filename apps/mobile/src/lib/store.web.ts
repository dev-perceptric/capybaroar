import { api, queries } from "./api";

// Browsers have no App Store. These stand in so the plans screen can be looked at in one: nothing is bought.
export const watchStore = () => () => {};
export const prices = async (products: string[]): Promise<Record<string, string>> => Object.fromEntries(products.map((p, i) => [p, ["$29.00", "$49.00", "$99.00"][i] ?? "$0.00"]));
export const buy = async (product: string, workspace: string): Promise<string | null> => {
  const test = (window as unknown as { buy?: (product: string, workspace: string) => Promise<string | null> }).buy;
  if (!test) return "Plans are sold in the iPhone app";
  const problem = await test(product, workspace);
  await queries.invalidateQueries({ queryKey: ["plan"] });
  return problem;
};
export const restore = async (): Promise<{ text: string; bad?: boolean } | null> => ({ text: "This Apple Account has no Capybaroar plan" });
export const managePlan = async () => void (await api("/mobile/plan"));
