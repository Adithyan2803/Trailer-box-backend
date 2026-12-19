import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import AdminModel from "../models/Admin.js";
import { authenticateAdmin } from "../middleware/auth.js";

const router = express.Router();

const hasEnvAdmin = () =>
  Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

const signAdminToken = (payload) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("Missing JWT_SECRET in server config");
  }
  return jwt.sign(
    { id: payload.id, email: payload.email, name: payload.name, role: "admin" },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );
};

// Check whether an admin account already exists (for one-time setup flow)
router.get("/status", async (req, res) => {
  try {
    const count = await AdminModel.countDocuments();
    res.status(200).json({ hasAdmin: count > 0 || hasEnvAdmin() });
  } catch (error) {
    console.error("Admin status error:", error);
    res.status(500).json({ success: false, message: "Failed to check admin status" });
  }
});

// One-time setup to create the very first admin if none exists yet
router.post("/setup", async (req, res) => {
  try {
    const existingCount = await AdminModel.countDocuments();
    if (existingCount > 0 || hasEnvAdmin()) {
      return res.status(403).json({
        success: false,
        message: "Admin account already exists. Please sign in.",
      });
    }

    const { name, email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await AdminModel.create({
      name: (name || "Admin").trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin",
    });

    const token = signAdminToken({
      id: admin._id,
      email: admin.email,
      name: admin.name,
    });

    res.status(201).json({
      success: true,
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (error) {
    console.error("Admin setup error:", error);
    res.status(500).json({ success: false, message: "Admin setup failed" });
  }
});

// Admin login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Optional .env admin credential check
    if (
      hasEnvAdmin() &&
      normalizedEmail === process.env.ADMIN_EMAIL.trim().toLowerCase() &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = signAdminToken({
        id: "env-admin",
        email: normalizedEmail,
        name: "Admin",
      });
      return res.status(200).json({
        success: true,
        token,
        admin: { id: "env-admin", name: "Admin", email: normalizedEmail, role: "admin" },
      });
    }

    const admin = await AdminModel.findOne({ email: normalizedEmail });
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials",
      });
    }

    const token = signAdminToken({
      id: admin._id,
      email: admin.email,
      name: admin.name,
    });

    res.status(200).json({
      success: true,
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({ success: false, message: "Admin login failed" });
  }
});

// Verify current JWT token
router.get("/me", authenticateAdmin, (req, res) => {
  res.status(200).json({
    success: true,
    admin: {
      id: req.admin.id,
      email: req.admin.email,
      name: req.admin.name || "Admin",
      role: req.admin.role,
    },
  });
});

export default router;
