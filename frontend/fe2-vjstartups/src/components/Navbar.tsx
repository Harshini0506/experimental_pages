import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Menu } from "lucide-react";
import { useState } from "react";
// import ThemeToggle from "./ThemeToggle";
import { useUser } from "../pages/UserContext"; // import the context
import vjLogo from "@/assets/vj-logo.png";

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useUser(); // get user and setUser from context
  const [isOpen, setIsOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;


  console.log("Navbar User: here", user); // Debugging statement

  // Smart name truncation for better UX
  const truncateName = (name: string, maxLength: number = 15) => {
    if (!name || name.length <= maxLength) return name;

    // Try to keep the first name if possible
    const words = name.split(' ');
    if (words.length > 1 && words[0].length <= maxLength - 3) {
      return `${words[0]} ${words[1].charAt(0)}.`;
    }

    // Otherwise, truncate and add ellipsis
    return `${name.substring(0, maxLength - 1)}…`;
  };

  // logout function
  const handleLogout = async () => {
    // If Demo Mode is enabled, skip the external logout check
    if (import.meta.env.VITE_DEMO_MODE === 'true') {
      setUser(null);
      navigate("/login");
      setIsOpen(false);
      return;
    }

    try {
      console.log('🔍 Step 1: Logging out from auth server (3115)...');

      // Step 1: Logout from auth server (3115)
      await fetch(`${import.meta.env.VITE_AUTH_URL}/logout`, {
        method: "POST",
        credentials: "include",
      });
      console.log('✅ Step 1 Complete - Logged out from auth server');

      setUser(null);
    } catch (error) {
      console.error('❌ Logout error:', error);
      setUser(null); // Still log out locally even if server request fails
    }
    setUser(null); // clears context and localStorage
    navigate("/login"); // redirect to login page
    setIsOpen(false); // close mobile menu
  };

  // Function to handle navigation link clicks
  const handleNavClick = () => {
    setIsOpen(false); // close mobile menu when nav link is clicked
  };

  return (
    <TooltipProvider>
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-vj-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-3">
              <img
                src={vjLogo}
                alt="VJ Startups"
                className="h-8 md:h-10 transition-transform hover:scale-105"
              />
              <div className="font-playfair text-xl md:text-2xl font-bold text-vj-primary">
                VJ Startups
              </div>
            </Link>

            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              <Link
                to="/problems"
                className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/problems") ? "text-vj-primary" : "text-vj-muted"
                  }`}
              >
                Problems
              </Link>
              <Link
                to="/ideas"
                className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/ideas") ? "text-vj-primary" : "text-vj-muted"
                  }`}
              >
                Ideas
              </Link>
              <Link
                to="/startups"
                className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/startups") ? "text-vj-primary" : "text-vj-muted"
                  }`}
              >
                Startups
              </Link>
              <Link
                to="/programs"
                className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/programs") ? "text-vj-primary" : "text-vj-muted"
                  }`}
              >
                Programs
              </Link>
              <Link
                to="/club"
                className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/club") ? "text-vj-primary" : "text-vj-muted"
                  }`}
              >
                Club
              </Link>
              {location.pathname !== "/login" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-vj-primary text-vj-primary hover:bg-transparent hover:text-vj-primary transition-all duration-300 font-bold px-4 py-2 text-sm ml-5 hover:scale-105 active:scale-95"
                  onClick={() => {
                    navigate("/login");
                    setIsOpen(false);
                  }}
                >
                  Change Role
                </Button>
              )}
            </nav>

            {/* Actions */}
            <div className="flex items-center space-x-4">
              {/* <ThemeToggle /> */}

              {/* Desktop Actions */}
              <div className="hidden md:flex items-center space-x-4">
                {/* Action buttons moved to main nav as per request */}
              </div>

              {/* Mobile Menu */}
              <div className="md:hidden flex items-center space-x-3">
                {/* User Profile Picture (Mobile) */}
                {user && (
                  <img
                    src={user.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'User')}&background=random`}
                    alt={user.name || 'User'}
                    className="w-8 h-8 rounded-full border-2 border-vj-accent/20 object-cover"
                    title={user.name || 'User Profile'}
                  />
                )}

                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                  <SheetTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="p-2"
                    >
                      <Menu className="h-5 w-5" />
                      <span className="sr-only">Toggle menu</span>
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                    <nav className="flex flex-col space-y-4">
                      <Link
                        to="/"
                        className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/") ? "text-vj-primary" : "text-vj-muted"
                          }`}
                        onClick={handleNavClick}
                      >
                        Home
                      </Link>
                      <Link
                        to="/problems"
                        className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/problems") ? "text-vj-primary" : "text-vj-muted"
                          }`}
                        onClick={handleNavClick}
                      >
                        Problems
                      </Link>
                      <Link
                        to="/ideas"
                        className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/ideas") ? "text-vj-primary" : "text-vj-muted"
                          }`}
                        onClick={handleNavClick}
                      >
                        Ideas
                      </Link>
                      <Link
                        to="/startups"
                        className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/startups") ? "text-vj-primary" : "text-vj-muted"
                          }`}
                        onClick={handleNavClick}
                      >
                        Startups
                      </Link>
                      <Link
                        to="/programs"
                        className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/programs") ? "text-vj-primary" : "text-vj-muted"
                          }`}
                        onClick={handleNavClick}
                      >
                        Programs
                      </Link>
                      <Link
                        to="/club"
                        className={`text-sm font-medium transition-colors hover:text-vj-primary ${isActive("/club") ? "text-vj-primary" : "text-vj-muted"
                          }`}
                        onClick={handleNavClick}
                      >
                        Club
                      </Link>
                      {location.pathname !== "/login" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full justify-center border-vj-primary text-vj-primary hover:bg-transparent hover:text-vj-primary transition-all duration-300 font-bold mt-4 py-2 text-sm hover:scale-105 active:scale-95"
                          onClick={() => {
                            navigate("/login");
                            setIsOpen(false);
                          }}
                        >
                          Change Role
                        </Button>
                      )}

                      {/* Mobile Actions */}
                      <div className="pt-4 border-t border-border">
                        {/* Mobile action button removed as per request */}
                      </div>
                    </nav>
                  </SheetContent>
                </Sheet>
              </div>

              {/* <Link to="/submit">
              <Button size="sm" className="btn-primary">
                Submit Problem
              </Button>
            </Link> */}
            </div>
          </div>
        </div>
      </header>
    </TooltipProvider>
  );
};

export default Navbar;
