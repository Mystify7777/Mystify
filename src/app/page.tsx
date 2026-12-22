import { contactDelivery } from "@/features/recruiter/contact-server";
import { ObservatoryShell } from "@/components/shell/observatory-shell";

import { homeMetadata, publicOrigin } from "./site";
export const metadata = homeMetadata(publicOrigin(process.env));

export default function HomePage() {
  return <ObservatoryShell delivery={contactDelivery(process.env)} />;
}
