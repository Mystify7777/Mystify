import { contactDelivery } from "@/features/recruiter/contact-server";
import { ObservatoryShell } from "@/components/shell/observatory-shell";

export default function HomePage() {
  return <ObservatoryShell delivery={contactDelivery(process.env)} />;
}
