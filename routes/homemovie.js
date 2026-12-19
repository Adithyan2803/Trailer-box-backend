import express from "express";
import mongoose from "mongoose";
const router=express.Router();
import HomeModel from "../models/Homepage.js";
import { authenticateAdmin } from "../middleware/auth.js";

router.post("/insert", authenticateAdmin, async (req, res) => {
  //for home page movie
  const { bgimage, titleimage, description, matchstring } = req.body;
  try {
    const home = new HomeModel({
      bgimage,
      titleimage,
      description,
      matchstring,
    });
    await home.save();
    console.log(home);
    res.status(200).json({ message: "successfully inserted" });
  } catch (error) {
    console.log("error in posting");
  }
});

router.get("/homemovie", async (req, res) => {
  const home = await HomeModel.find();
  try {
    console.log(home);
    res.status(200).json(home);
  } catch (error) {
    console.log("error fetching");
  }
});

router.delete("/homemovie/:id", authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid entry ID" });
  }
  try {
    const deleted = await HomeModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Home entry not found" });
    }
    res.status(200).json({ message: "Deleted successfully", deleted });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error deleting home entry" });
  }
});

export default router;