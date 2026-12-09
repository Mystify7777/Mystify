/**
 * The visitor mode. Defined here, below both the session store and the shell
 * application contract, so neither has to import the other for a foundational
 * type. `@/state/use-observatory-store` and `@/components/modes/mode-gateway`
 * re-export it, so existing imports keep working.
 */
export type ObservatoryMode = "recruiter" | "explorer" | "engineer";
