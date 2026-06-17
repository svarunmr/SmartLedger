import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { Menu, X, LogOut, Home, ReceiptText, TrendingUp, FileText, Calculator, PieChart, BriefcaseBusiness } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { path: '/', label: 'Dashboard', icon: Home },
    { path: '/transactions', label: 'Transactions', icon: ReceiptText },
    { path: '/analysis', label: 'Analysis', icon: TrendingUp },
    { path: '/investments', label: 'Investments', icon: PieChart },
    { path: '/portfolio', label: 'Portfolio', icon: BriefcaseBusiness },
    { path: '/sip-planner', label: 'SIP Planner', icon: Calculator },
    { path: '/tax-planning', label: 'Tax Planning', icon: FileText },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-cyan-500/15 bg-zinc-950/90 backdrop-blur-xl">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-5 lg:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-cyan-400 flex items-center justify-center">
              <span className="text-white font-bold text-sm">AI</span>
            </div>
            <span className="text-lg font-semibold text-white transition-all group-hover:text-cyan-200">
              SmartLedgerAI
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex">
            {navItems.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 transition-all ${
                  isActive(path)
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50'
                    : 'text-slate-300 hover:text-cyan-400 hover:bg-slate-700/50'
                }`}
              >
                <Icon size={16} />
                <span className="text-xs font-medium">{label}</span>
              </Link>
            ))}
          </div>

          {/* User Info & Logout */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {user && (
              <>
                <div className="text-right">
                  <p className="max-w-[120px] truncate text-sm font-medium text-white">{user.username || user.email}</p>
                  <p className="text-xs text-slate-400">Account</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-300 transition-all hover:bg-rose-500/20"
                >
                  <LogOut size={18} />
                  <span className="text-sm font-medium">Logout</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-2 transition-all hover:bg-slate-700/50 lg:hidden"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-cyan-500/20 bg-slate-900/95 backdrop-blur-xl">
          <div className="px-4 py-4 space-y-2">
            {navItems.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  isActive(path)
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50'
                    : 'text-slate-300 hover:text-cyan-400 hover:bg-slate-700/50'
                }`}
              >
                <Icon size={18} />
                <span className="font-medium">{label}</span>
              </Link>
            ))}
            {user && (
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30 transition-all mt-4"
              >
                <LogOut size={18} />
                <span className="font-medium">Logout</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
