import { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import FloatingActionButton from "./FloatingActionButton";

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-background">
      {import.meta.env.VITE_DEMO_MODE === 'true' && (
        <div className="bg-gradient-to-r from-red-600 to-orange-600 text-white py-1 px-4 text-center text-xs font-bold uppercase tracking-widest sticky top-0 z-[100] shadow-md animate-pulse">
          Demo Mode Enabled — Data Resets Weekly
        </div>
      )}
      <Navbar />
      <main>{children}</main>
      <Footer />
      <FloatingActionButton />
    </div>
  );
};

export default Layout;