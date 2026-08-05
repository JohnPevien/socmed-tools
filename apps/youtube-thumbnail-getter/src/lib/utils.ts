import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind classes intelligently while supporting clsx conditional API.
 */
export function cn(...inputs: ClassValue[]) {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return twMerge(clsx(inputs)) as string;
}
