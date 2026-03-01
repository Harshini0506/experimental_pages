import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import './Navi.css';
import logo from '../assets/logo2.jpeg';
import '../styles/Navbar.css';
import { FaHome, FaEnvelopeOpenText, FaListAlt, FaUser } from 'react-icons/fa';


function NavigationBar() {
  const [user, setUser] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const navRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Utility to get cookies
  const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
  };

  // Fetch user state from /check-auth endpoint
  const fetchUserState = async () => {
    // In Demo Mode, check cookie first
    if (import.meta.env.VITE_DEMO_MODE === 'true') {
      const userCookie = getCookie('user');
      if (userCookie) {
        try {
          setUser(JSON.parse(decodeURIComponent(userCookie)));
          return;
        } catch (e) { }
      }
      setUser(null);
      return;
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_AUTH_SERVER_URL}/check-auth`, {
        method: 'GET',
        credentials: 'include',
      });
      const data = await res.json();
      if (data && data.logged_in) {
        setUser(data.logged_in);
      } else {
        setUser(null);
      }
    } catch (err) {
      setUser(null);
    }
  };

  useEffect(() => {
    fetchUserState();

    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);

    // Listen for login/logout events to refresh user state
    const handleLogin = () => fetchUserState();
    const handleLogout = () => fetchUserState();
    window.addEventListener('user-login', handleLogin);
    window.addEventListener('user-logout', handleLogout);

    return () => {
      window.removeEventListener('resize', checkScreenSize);
      window.removeEventListener('user-login', handleLogin);
      window.removeEventListener('user-logout', handleLogout);
    };
  }, []);

  // Toggle Menu manually
  const toggleMenu = () => {
    const nav = navRef.current;
    if (!nav) return;
    if (menuVisible) {
      collapseMenu(nav);
    } else {
      expandMenu(nav);
    }
    setMenuVisible(!menuVisible);
  };

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      const nav = navRef.current;
      const toggler = document.querySelector('.navbar-toggler');

      if (
        menuVisible &&
        nav &&
        !nav.contains(event.target) &&
        !toggler.contains(event.target)
      ) {
        collapseMenu(nav);
        setMenuVisible(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuVisible]);

  return (
    <div className="navbar-wrapper w-full">
      {import.meta.env.VITE_DEMO_MODE === 'true' && (
        <div className="demo-banner bg-yellow-400 text-black text-center py-1 font-bold text-sm">
          ⚠️ DEMO MODE ACTIVE - DATA WILL BE RESET WEEKLY
        </div>
      )}
      <div className="navbar navbar-expand-md p-2">
        <Link className="navbar-brand mx-md-4" to="">
          <img src={logo} alt="VNR Wall Logo" className="logo" />
        </Link>

        <button
          className="navbar-toggler ms-0"
          type="button"
          onClick={toggleMenu}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div
          ref={navRef}
          className={`custom-collapse navbar-collapse justify-content-end ${menuVisible ? 'showing' : ''}`}
        >
          <ul className="navbar-nav pr-5">
            <li className="nav-item">
              <Link className="nav-link" to="">
                <FaHome className="nav-icon" /> Home
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="submit">
                <FaEnvelopeOpenText className="nav-icon" /> Submit Info
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="responses">
                <FaListAlt className="nav-icon" /> View Responses
              </Link>
            </li>
            <li className="nav-item">
              {import.meta.env.VITE_DEMO_MODE === 'true' ? (
                location.pathname !== '/login' && (
                  <div className="d-flex align-items-center">
                    {user && (
                      <span className={`role-badge ${user.role}`}>
                        {user.role === 'admin' ? '🛡 Admin' : '🎓 Student'}
                      </span>
                    )}
                    <button className="btn btn-warning px-3 mx-2 fw-bold change-role-btn" onClick={() => {
                      // Clear cookie in demo mode to force re-selection
                      document.cookie = "user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
                      window.dispatchEvent(new Event("user-logout"));
                      navigate('/login');
                    }}>
                      <FaUser className="nav-icon" /> Change Role
                    </button>
                  </div>
                )
              ) : (
                user ? (
                  <button className="btn btn-primary px-3 mx-2" onClick={() => navigate('/profile')}>
                    <FaUser className="nav-icon" /> Profile
                  </button>
                ) : (
                  <button className="btn btn-primary px-3 mx-2" onClick={() => navigate('/login')}>
                    <FaUser className="nav-icon" /> Login
                  </button>
                )
              )}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// Utility to expand with animation
function expandMenu(el) {
  el.style.display = 'block';
  const height = el.scrollHeight;
  el.style.height = '0px';

  requestAnimationFrame(() => {
    el.style.transition = 'height 300ms ease';
    el.style.height = height + 'px';
  });

  el.addEventListener('transitionend', () => {
    el.style.height = '';
    el.style.transition = '';
  }, { once: true });
}

// Utility to collapse with animation
function collapseMenu(el) {
  const height = el.scrollHeight;
  el.style.height = height + 'px';

  requestAnimationFrame(() => {
    el.style.transition = 'height 300ms ease';
    el.style.height = '0px';
  });

  el.addEventListener('transitionend', () => {
    el.style.display = 'none';
    el.style.height = '';
    el.style.transition = '';
  }, { once: true });
}

export default NavigationBar;
