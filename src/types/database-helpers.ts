// Row/enum helpers over the generated types. Safe for client and server code.
import type { Database, Json } from "./database";

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];

/** Casts a plain object to a non-null JSON column value. */
export const asJson = (v: unknown) => v as NonNullable<Json>;
