import { contactDelivery } from "@/features/recruiter/contact-server";
import { ObservatoryGate } from "@/components/shell/observatory-gate";

import { homeMetadata, publicOrigin } from "./site";
export const metadata = homeMetadata(publicOrigin(process.env));

export default function HomePage() {
  return <ObservatoryGate delivery={contactDelivery(process.env)} />;
}
