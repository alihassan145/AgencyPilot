import TopNavbar from "../components/TopNav";
import { LAYOUT_CLASSES, createPageLayout } from "../styles/layoutSystem";

export default function Layout({ children, onTabChange }) {
  const layout = createPageLayout({
    container: "full",
    background: "bg-gray-50",
  });

  return (
    <div className={layout.wrapper}>
      <TopNavbar onTabChange={onTabChange} />
      <main className="py-6 sm:py-8">
        <div className={layout.container}>{children}</div>
      </main>
    </div>
  );
}
