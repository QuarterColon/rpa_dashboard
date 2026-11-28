import "./globals.css";
import "./theme.css";
import ThemeToggle from "./theme-toggle";
import GlobalSidebar from "./global-sidebar";
export const metadata = {
  title: "A360 Work Monitor",
  description: "Work item lifecycle monitoring dashboard",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <GlobalSidebar />
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}
