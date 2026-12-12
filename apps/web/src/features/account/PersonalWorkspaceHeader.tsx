import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import "./personal-workspace.css";

export function PersonalWorkspaceHeader({ title, children, backHref = "/account", backLabel = "Mi cuenta" }: {
  title: string;
  children?: ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return <header className="personal-workspace-header">
    <Link href={backHref} className="button ghost"><ChevronLeft size={18} aria-hidden="true" />{backLabel}</Link>
    <div><h1 className="page-title">{title}</h1>{children}</div>
  </header>;
}
