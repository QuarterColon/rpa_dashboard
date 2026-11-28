"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function GlobalSidebar() {
  const pathname = usePathname();
  return (
    <aside className="globalSidebar">
      <Link href="/" className="globalSidebarBrand"><span>A</span><b>Ops Monitor</b></Link>
      <small>WORKSPACES</small>
      <Link href="/" className={pathname === "/" ? "active" : ""}>AA Monitor</Link>
      <Link href="/sfp" className={pathname.startsWith("/sfp") ? "active" : ""}>Audit Logs</Link>
      <footer>CEN NETWORK OPERATIONS</footer>
    </aside>
  );
}
