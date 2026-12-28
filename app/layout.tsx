import Header from "@/components/Header";
import "./globals.css";
export const metadata = { title: "Монетный кабинет" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body><Header /><main>{children}</main></body></html>;
}
