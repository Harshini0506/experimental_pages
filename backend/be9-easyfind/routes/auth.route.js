const express = require("express");
const router = express.Router();
const fetch = require("node-fetch");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Admin = require("../models/Admin");
const jsonDb = require("../utils/jsonDb");

const AUTH_SERVER_URL = process.env.AUTH_SERVER_URL || "http://localhost:3115";


const ADMIN_EMAILS = process.env.ADMIN_EMAILS;

// Helper to set auth cookie locally
const setAuthCookie = (res, token) => {
  const isLocalhost = true; // For demo running locally
  const cookieDomain = isLocalhost ? undefined : '.vjstartup.com';
  const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days

  res.cookie('userToken', token, {
    domain: cookieDomain,
    path: '/',
    sameSite: 'Lax',
    secure: !isLocalhost,
    httpOnly: true,
    maxAge
  });
};

/* --- DEMO LOGIN ROUTE --- */
if (process.env.DEMO_MODE === 'true') {
  router.post("/demo/login", async (req, res) => {
    const { role } = req.body; // e.g., 'student', 'admin', 'security'
    console.log("🎭 Demo Login Attempt for role:", role);

    try {
      let user;
      // Find appropriate demo user
      if (role === 'admin') {
        let adminUser;
        if (process.env.DEMO_MODE === 'true') {
          adminUser = jsonDb.findOne('admins', { email: 'admin.demo@vnrvjiet.in' });
        } else {
          adminUser = await Admin.findOne({ email: 'admin.demo@vnrvjiet.in' });
        }

        if (adminUser) {
          user = {
            email: adminUser.email,
            name: adminUser.username,
            picture: "https://ui-avatars.com/api/?name=Admin+Demo&background=random",
            family_name: "Demo"
          };
        }
      } else if (role === 'student') {
        let studentUser;
        if (process.env.DEMO_MODE === 'true') {
          studentUser = jsonDb.findOne('users', { email: 'student.demo@vnrvjiet.in' });
        } else {
          studentUser = await User.findOne({ email: 'student.demo@vnrvjiet.in' });
        }

        if (studentUser) {
          user = {
            email: studentUser.email,
            name: studentUser.name,
            picture: "https://ui-avatars.com/api/?name=Student+Demo&background=random",
            family_name: "User"
          };
        }
      } else if (role === 'security') {
        let secUser;
        if (process.env.DEMO_MODE === 'true') {
          secUser = jsonDb.findOne('users', { email: 'security.demo@vnrvjiet.in' });
        } else {
          secUser = await User.findOne({ email: 'security.demo@vnrvjiet.in' });
        }

        if (secUser) {
          user = {
            email: secUser.email,
            name: secUser.name,
            picture: "https://ui-avatars.com/api/?name=Security+Demo&background=random",
            family_name: "Officer"
          };
        }
      }

      if (!user) {
        return res.status(404).json({ error: "Demo user not found for role: " + role });
      }

      // Generate Token
      const token = jwt.sign(user, process.env.AUTH_JWT_SECRET, { expiresIn: '30d' });

      // Set Cookie
      setAuthCookie(res, token);

      console.log("✅ Demo Login Successful:", user.email);
      return res.json({ token, user, logged_in: true });

    } catch (err) {
      console.error("❌ Demo Login Error:", err);
      return res.status(500).json({ error: "Internal Demo Login Error" });
    }
  });

  // Also a Logout for Demo
  router.post("/demo/logout", (req, res) => {
    setAuthCookie(res, ''); // clear it
    res.clearCookie('userToken');
    res.json({ success: true });
  });
}

router.post("/user/login", async (req, res) => {
  const { token } = req.body;

  try {
    const authRes = await fetch(`${AUTH_SERVER_URL}/auth/google`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    });

    if (!authRes.ok) {
      const errorText = await authRes.text();
      return res.status(authRes.status).json({ error: errorText });
    }

    const data = await authRes.json(); // { token, user }
    res.json(data); // 🔁 Send back exactly what auth server responded
  } catch (err) {
    console.error("Login forwarding failed:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/user/check-auth", async (req, res) => {
  // If DEMO_MODE, verify token locally
  if (process.env.DEMO_MODE === 'true') {
    const token = req.cookies.userToken;
    if (!token) return res.json({ logged_in: false });

    try {
      const user = jwt.verify(token, process.env.AUTH_JWT_SECRET);
      return res.json({ logged_in: true, user });
    } catch (err) {
      return res.json({ logged_in: false });
    }
  }

  // Original Logic
  try {
    const authRes = await fetch(`${AUTH_SERVER_URL}/check-auth`, {
      method: "GET",
      headers: {
        cookie: req.headers.cookie || "",
      },
    });

    const data = await authRes.json();
    res.status(authRes.status).json(data); // pass back the same response
  } catch (err) {
    console.error("❌ check-auth proxy failed:", err);
    res.status(500).json({ logged_in: false });
  }
});


router.post("/admin/login", async (req, res) => {
  const { token } = req.body;

  try {
    const authRes = await fetch(`${AUTH_SERVER_URL}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const setCookie = authRes.headers.raw && authRes.headers.raw()["set-cookie"];
    if (setCookie) res.setHeader("Set-Cookie", setCookie);

    if (!authRes.ok) {
      const errorText = await authRes.text();
      console.error("❌ Auth server login failed:", errorText);
      return res.status(authRes.status).json({ error: "Auth failed" });
    }

    const data = await authRes.json(); // contains { user, token }
    const { email } = data.user;

    if (!ADMIN_EMAILS.includes(email)) {
      return res.status(403).json({ error: "Not authorized as admin" });
    }

    return res.json(data); // Same structure as user login
  } catch (err) {
    console.error("❌ Admin login failed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});


router.get("/admin/check-auth", async (req, res) => {
  // If DEMO_MODE, verify locally
  if (process.env.DEMO_MODE === 'true') {
    const token = req.cookies.userToken;
    if (!token) return res.json({ logged_in: false });

    try {
      const user = jwt.verify(token, process.env.AUTH_JWT_SECRET);
      // Check admin access logic (email whitelist)
      // In demo mode, we might loosen this or check specifically for admin emails
      // The seeded seeds have known emails.
      const allowedAdmins = ADMIN_EMAILS ? ADMIN_EMAILS.split(',') : [];
      // Add demo admin to allowed list dynamically if not present?
      // Or ensure Seed matches ENV.
      // Let's just hardcode check for demo run
      if (user.email === 'admin.demo@vnrvjiet.in' || allowedAdmins.includes(user.email)) {
        return res.json({ logged_in: true, user });
      } else {
        return res.status(403).json({ logged_in: false, reason: "Not an admin" });
      }

    } catch (err) {
      return res.json({ logged_in: false });
    }
  }

  try {
    const authRes = await fetch(`${AUTH_SERVER_URL}/check-auth`, {
      method: "GET",
      headers: {
        cookie: req.headers.cookie || "",
      },
    });
    const allowedAdmins = ADMIN_EMAILS;
    const data = await authRes.json();
    console.log("response at admin/check-auth", data, authRes.ok, !allowedAdmins.includes(data.email));


    // Example list of allowed admin emails

    console.log("allowed admins", allowedAdmins, data.email)
    // If user is not logged in or not an allowed admin
    if (!authRes.ok || !data.logged_in || !allowedAdmins.includes(data.user.email)) {
      return res.status(403).json({ logged_in: false, reason: "Not an admin" });
    }

    // If all good, pass back original response
    return res.status(200).json(data);
  } catch (err) {
    console.error("❌ check-auth proxy failed:", err);
    res.status(500).json({ logged_in: false });
  }
});

// Logout relay: forward to auth server and pass back Set-Cookie to clear
router.post("/user/logout", async (req, res) => {
  try {
    const authRes = await fetch(`${AUTH_SERVER_URL}/logout`, {
      method: "POST",
      headers: {
        cookie: req.headers.cookie || "",
      },
    });

    // forward Set-Cookie headers if present
    const setCookie = authRes.headers.raw && authRes.headers.raw()["set-cookie"];
    if (setCookie) {
      res.setHeader("Set-Cookie", setCookie);
    }

    const text = await authRes.text();
    return res
      .status(authRes.status)
      .type(authRes.headers.get && authRes.headers.get("content-type") || "application/json")
      .send(text);
  } catch (err) {
    console.error("❌ logout relay failed:", err);
    res.status(500).json({ ok: false });
  }
});



module.exports = router;
