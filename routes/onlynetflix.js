import express from "express";
import mongoose from "mongoose";
import netflixmodel from "../models/Onlynetflix.js";
import { authenticateAdmin } from "../middleware/auth.js";
const router=express.Router();

router.post("/onlynetflix", authenticateAdmin, async (req,res) => {
   const {image,name,year,duration,director,cast,writers,rating,description,trailerurl,} = req.body;
   try {
    const onlyonflix = new netflixmodel({
        image,name,year,duration,director,cast,writers,rating,description,trailerurl
    })
    await onlyonflix.save();
    res.status(200).json({"Message":"Successfully Inserted"})
   } catch (error) {
        res.status(500).json({"Message":"Not inserted"})
        console.log(error);
   }
})

router.get("/onlyonnetflix", async (req,res) => {
    const onlyonflix = await netflixmodel.find()
    try {
        console.log(onlyonflix)
        res.status(200).json({onlyonflix});
    } catch (error) {
        console.log(error)
        res.status(500).json({"Message":"Error fetching movies"});
    }
})

router.get("/onlyonnetflix/:id",async (req,res) => {
    const id=req.params.id;
    try {
        const fetched_movie = await netflixmodel.findOne({_id: id});
        res.status(200).json(fetched_movie)
        console.log(fetched_movie)
    } catch (error) {
        console.log(error)
        console.log("error fetching movie")
        
    }
})

router.delete("/onlyonnetflix/:id", authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid movie ID" });
  }
  try {
    const deleted = await netflixmodel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Movie not found" });
    }
    res.status(200).json({ message: "Deleted successfully", deleted });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error deleting movie" });
  }
});

export default router;
