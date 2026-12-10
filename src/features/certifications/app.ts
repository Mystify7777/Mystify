import { SHARED_APP_ACCESS, defineApp } from "@/components/shell/apps/contract";
import { CertificationsApp } from "@/features/certifications/certifications-app";

/**
 * The Credentials App. The visitor-facing name is "Credentials" because no
 * formal certification is documented: the records are a competition finalist
 * result and any awards added later. The app ID stays "certifications": IDs
 * are permanent and already reserved in APP_IDS (contract.ts).
 *
 * Registered in `components/shell/apps/app-registry.ts`. It takes no registry
 * target, so it declares no `accepts`.
 */
export const certificationsApp = defineApp({
  id: "certifications",
  title: "Credentials",
  description:
    "Competition and award records, each with its verification state.",
  keywords: [
    "credentials",
    "competitions",
    "awards",
    "recognition",
    "hackathon",
    "verification",
    "evidence",
  ],
  access: SHARED_APP_ACCESS,
  component: CertificationsApp,
});
