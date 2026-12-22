import { Download } from "lucide-react";
import s from "./owner.module.css";

type Props =
  | { kind: "feedback"; category: string; status: string }
  | {
      kind: "analytics" | "modes" | "projects" | "apps";
      days: number;
      mode?: string;
    };
export function CsvLink(props: Props) {
  const query = new URLSearchParams({ kind: props.kind });
  if (props.kind === "feedback") {
    query.set("category", props.category);
    query.set("status", props.status);
  } else {
    query.set("days", String(props.days));
    if (props.mode) query.set("mode", props.mode);
  }
  const label =
    props.kind === "feedback"
      ? "Download all matching feedback as CSV"
      : "Download " + props.kind + " as CSV";
  return (
    <a
      className={s.csv}
      href={"/owner/export?" + query}
      download
      title={label}
      aria-label={label}
    >
      <Download size={14} /> CSV
    </a>
  );
}
