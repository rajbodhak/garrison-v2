import Header from "@/components/shop/Header";
import Footer from "@/components/shop/Footer";
import Preloader from "@/components/shop/Preloader";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Preloader />
      <Header />
      <main className="mx-auto min-h-[60vh] max-w-6xl px-4 py-6">{children}</main>
      <Footer />
    </>
  );
}