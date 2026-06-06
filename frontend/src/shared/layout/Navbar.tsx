import { Link } from "react-router-dom";
import { Car, Menu, MessageSquare } from "lucide-react";
import { useAuth } from "../../features/auth";

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <nav className="bg-white shadow-md">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="text-2xl font-bold text-primary-600">
            <Car size={24} className="inline-block mr-1" /> CovoitHub
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/search" className="text-gray-700 hover:text-primary-600">
              Rechercher
            </Link>
            <Link
              to="/create-ride"
              className="text-gray-700 hover:text-primary-600"
            >
              Proposer un trajet
            </Link>
            {isAuthenticated && (
              <Link
                to="/suggestions"
                className="text-gray-700 hover:text-primary-600"
              >
                Suggestions
              </Link>
            )}
            {isAuthenticated && (
              <Link
                to="/dashboard"
                className="text-gray-700 hover:text-primary-600"
              >
                Dashboard
              </Link>
            )}
            {isAuthenticated && (
              <Link
                to="/messages"
                className="text-gray-700 hover:text-primary-600 flex items-center gap-1"
              >
                <MessageSquare size={18} />
                Messages
              </Link>
            )}

            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="text-gray-700 hover:text-primary-600"
                >
                  {user?.firstName || "Profil"}
                </Link>
                <button
                  onClick={logout}
                  className="text-gray-700 hover:text-primary-600"
                >
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  data-testid="nav-login-link"
                  className="text-gray-700 hover:text-primary-600"
                >
                  Connexion
                </Link>
                <Link to="/register" className="btn-primary">
                  Inscription
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden">
            <Menu size={24} />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
