const express = require("express");
const router = express.Router();
const Problem = require("../models/Problems");
const multer = require("multer");
const { uploadToCloudinary } = require("../utils/cloudinary");
const jsonDb = require("../utils/jsonDb");

// -------------------- MULTER (memory storage) --------------------
const storage = multer.memoryStorage();
const upload = multer({ storage });

// -------------------- ROUTES --------------------
router.post("/problem", upload.single("image"), async (req, res) => {
  try {
    const {
      title,
      briefparagraph,
      description,
      marketSize,
      existingSolutions,
      currentGaps,
      targetCustomers,
      background,
      scalability,
      addedByName,
      addedByEmail,
      collaborators,
      tags,
    } = req.body;

    let imageUrl = null;

    // If image uploaded → send to Cloudinary
    if (req.file) {
      imageUrl = await uploadToCloudinary(req.file.buffer, "problems");
    }

    // Generate unique problemId
    let nextId = 1;
    if (process.env.DEMO_MODE === 'true') {
      const demoProblems = jsonDb.find('problems');
      const maxId = demoProblems.reduce((max, p) => Math.max(max, parseInt(p.problemId) || 0), 0);
      nextId = maxId + 1;
    } else {
      const maxProblemResult = await Problem.aggregate([
        { $addFields: { problemIdNum: { $toInt: "$problemId" } } },
        { $sort: { problemIdNum: -1 } },
        { $limit: 1 }
      ]);
      const maxProblem = maxProblemResult.length > 0 ? maxProblemResult[0] : null;
      nextId = maxProblem ? (parseInt(maxProblem.problemId) + 1) : 1;
    }

    // Ensure tags is always an array
    const formattedTags = tags ? (Array.isArray(tags) ? tags : [tags]) : [];

    // Process and validate collaborators
    let formattedCollaborators = [];
    if (collaborators) {
      const collabArray = Array.isArray(collaborators) ? collaborators : [collaborators];
      // Filter out empty strings and validate @vnrvjiet.in suffix
      formattedCollaborators = collabArray
        .filter(email => email && email.trim())
        .map(email => email.trim())
        .filter(email => email.endsWith('@vnrvjiet.in'));
    }

    const problemData = {
      problemId: nextId.toString(),
      title,
      briefparagraph,
      description,
      marketSize,
      existingSolutions,
      currentGaps,
      targetCustomers,
      image: imageUrl,
      upvotes: 0,
      upvotedBy: [],
      comments: [],
      background,
      scalability,
      addedByName,
      addedByEmail,
      collaborators: formattedCollaborators,
      tags: formattedTags,
      createdAt: new Date(),
    };

    let savedProblem;
    if (process.env.DEMO_MODE === 'true') {
      savedProblem = jsonDb.insertOne('problems', problemData);
    } else {
      const problem = new Problem(problemData);
      savedProblem = await problem.save();
    }

    res.status(201).json(savedProblem);

  } catch (error) {
    console.error("Error creating problem:", error);
    res.status(500).json({ message: "Problem creation failed" });
  }
});

// ✅ Get all problems with pagination
router.get("/problems", async (req, res) => {
  console.log('🔍 GET /problems hit');
  console.log('🔍 Query:', req.query);
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    let problems;
    let total;

    if (process.env.DEMO_MODE === 'true') {
      const allProblems = jsonDb.find('problems');
      console.log('🔍 DEMO_MODE: Found', allProblems.length, 'problems in JSON DB');
      total = allProblems.length;
      problems = allProblems
        .map(p => ({
          ...p,
          upvotedBy: p.upvotedBy || [],
          comments: p.comments || []
        }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(skip, skip + limit);
    } else {
      problems = await Problem.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
      total = await Problem.countDocuments();
    }

    // If no problems found, check if we should return mock data (only for prod if empty)
    if (problems.length === 0 && process.env.DEMO_MODE !== 'true') {
      const mockProblems = require('../data/mockProblems');
      return res.status(200).json({
        problems: mockProblems,
        pagination: {
          currentPage: 1,
          totalPages: 1,
          totalItems: mockProblems.length,
          itemsPerPage: mockProblems.length,
          hasNextPage: false,
          hasPrevPage: false
        }
      });
    }

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      problems,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error("Error fetching problems:", error);
    res.status(500).json({ message: "Failed to fetch problems" });
  }
});

// ✅ Get a single problem by problemId
router.get("/problems/:id", async (req, res) => {
  try {
    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: req.params.id });
    } else {
      problem = await Problem.findOne({ problemId: req.params.id });
    }

    if (!problem) {
      if (process.env.DEMO_MODE !== 'true') {
        const mockProblems = require('../data/mockProblems');
        const mockProblem = mockProblems.find(p => p.problemId === req.params.id);
        if (mockProblem) return res.status(200).json(mockProblem);
      }
      return res.status(404).json({ message: "Problem not found" });
    }

    res.status(200).json(problem);
  } catch (error) {
    console.error("Error fetching problem:", error);
    res.status(500).json({ message: "Failed to fetch problem" });
  }
});

// ✅ Delete a single problem by problemId
// router.delete("/problems/:id", async (req, res) => {
//   try {
//     const deletedProblem = await Problem.findOneAndDelete({ problemId: req.params.id });

//     if (!deletedProblem) {
//       return res.status(404).json({ message: "Problem not found" });
//     }

//     res.status(200).json({ message: "Problem deleted successfully", problem: deletedProblem });
//   } catch (error) {
//     console.error("Error deleting problem:", error);
//     res.status(500).json({ message: "Failed to delete problem" });
//   }
// });


// ✅ Toggle Upvote a problem
router.post("/problem/:id/upvote", async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.body;

    if (!email) return res.status(400).json({ message: "User email is required" });

    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: id });
      if (!problem) return res.status(404).json({ message: "Problem not found" });

      const upvotedBy = Array.isArray(problem.upvotedBy) ? problem.upvotedBy : [];
      const alreadyUpvoted = upvotedBy.includes(email);

      if (alreadyUpvoted) {
        problem.upvotedBy = upvotedBy.filter(u => u !== email);
        problem.upvotes = (problem.upvotes || 0) - 1;
      } else {
        problem.upvotedBy = [...upvotedBy, email];
        problem.upvotes = (problem.upvotes || 0) + 1;
      }
      jsonDb.updateOne('problems', { problemId: id }, { upvotedBy: problem.upvotedBy, upvotes: problem.upvotes });
    } else {
      problem = await Problem.findOne({ problemId: id });
      if (!problem) return res.status(404).json({ message: "Problem not found" });

      const alreadyUpvoted = problem.upvotedBy.includes(email);
      if (alreadyUpvoted) {
        problem.upvotedBy = problem.upvotedBy.filter(u => u !== email);
        problem.upvotes -= 1;
      } else {
        problem.upvotedBy.push(email);
        problem.upvotes += 1;
      }
      await problem.save();
    }

    res.status(200).json(problem);
  } catch (error) {
    console.error("Error toggling upvote:", error);
    res.status(500).json({ message: "Failed to toggle upvote" });
  }
});

// ✅ Add a comment to a problem
router.post("/problem/:id/comment", async (req, res) => {
  try {
    const { id } = req.params;
    const { comment, name, email } = req.body;

    if (!comment || !name || !email) {
      return res.status(400).json({ message: "Comment, name, and email are required" });
    }

    const newComment = {
      commentId: Date.now().toString(),
      text: comment,
      name,
      email,
      createdAt: new Date(),
      likes: 0,
      likedBy: [],
      replies: []
    };

    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: id });
      if (!problem) return res.status(404).json({ message: "Problem not found" });
      const comments = Array.isArray(problem.comments) ? problem.comments : [];
      comments.push(newComment);
      problem = jsonDb.updateOne('problems', { problemId: id }, { comments });
    } else {
      problem = await Problem.findOneAndUpdate(
        { problemId: id },
        { $push: { comments: newComment } },
        { new: true }
      );
    }

    if (!problem) return res.status(404).json({ message: "Problem not found" });
    res.status(200).json(problem);
  } catch (error) {
    console.error("Error commenting on problem:", error);
    res.status(500).json({ message: "Failed to add comment" });
  }
});

// GET /problem-api/problem/:id/comments
router.get("/problem/:id/comments", async (req, res) => {
  try {
    const { id } = req.params;
    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: id });
    } else {
      problem = await Problem.findOne({ problemId: id });
    }
    if (!problem) return res.status(404).json({ message: "Problem not found" });
    res.status(200).json({ comments: problem.comments || [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch comments" });
  }
});

// POST /problem-api/problem/:id/comment/:commentId/reply
router.post("/problem/:id/comment/:commentId/reply", async (req, res) => {
  try {
    const { id, commentId } = req.params;
    const { reply, name, email } = req.body;

    if (!reply || !name || !email) {
      return res.status(400).json({ message: "Reply, name, and email are required" });
    }

    const newReply = {
      replyId: Date.now().toString(),
      text: reply,
      name,
      email,
      createdAt: new Date(),
      likes: 0,
      likedBy: [],
    };

    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: id });
      if (!problem) return res.status(404).json({ message: "Problem not found" });
      const comments = problem.comments || [];
      const commentIndex = comments.findIndex(c => c.commentId === commentId);
      if (commentIndex === -1) return res.status(404).json({ message: "Comment not found" });

      comments[commentIndex].replies = Array.isArray(comments[commentIndex].replies) ? comments[commentIndex].replies : [];
      comments[commentIndex].replies.push(newReply);
      problem = jsonDb.updateOne('problems', { problemId: id }, { comments });
    } else {
      problem = await Problem.findOneAndUpdate(
        { problemId: id, "comments.commentId": commentId },
        { $push: { "comments.$.replies": newReply } },
        { new: true }
      );
    }

    if (!problem) return res.status(404).json({ message: "Problem or comment not found" });
    res.status(200).json({ comments: problem.comments });
  } catch (err) {
    console.error("Error adding reply:", err);
    res.status(500).json({ message: "Failed to add reply" });
  }
});

// POST /problem-api/problem/:id/comment/:commentId/like
router.post("/problem/:id/comment/:commentId/like", async (req, res) => {
  try {
    const { id, commentId } = req.params;
    const { email, replyId } = req.body;

    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: id });
      if (!problem) return res.status(404).json({ message: "Problem not found" });

      const comments = problem.comments || [];
      const comment = comments.find(c => c.commentId === commentId);
      if (!comment) return res.status(404).json({ message: "Comment not found" });

      if (replyId && replyId !== 'null') {
        const reply = (comment.replies || []).find(r => r.replyId === replyId);
        if (!reply) return res.status(404).json({ message: "Reply not found" });
        reply.likedBy = Array.isArray(reply.likedBy) ? reply.likedBy : [];
        if (reply.likedBy.includes(email)) reply.likedBy = reply.likedBy.filter(e => e !== email);
        else reply.likedBy.push(email);
        reply.likes = reply.likedBy.length;
      } else {
        comment.likedBy = Array.isArray(comment.likedBy) ? comment.likedBy : [];
        if (comment.likedBy.includes(email)) comment.likedBy = comment.likedBy.filter(e => e !== email);
        else comment.likedBy.push(email);
        comment.likes = comment.likedBy.length;
      }
      problem = jsonDb.updateOne('problems', { problemId: id }, { comments });
    } else {
      problem = await Problem.findOne({ problemId: id });
      if (!problem) return res.status(404).json({ message: "Problem not found" });

      if (replyId && replyId !== 'null') {
        const comment = problem.comments.find(c => c.commentId === commentId);
        const reply = comment.replies.find(r => r.replyId === replyId);
        reply.likedBy = reply.likedBy || [];
        if (reply.likedBy.includes(email)) reply.likedBy = reply.likedBy.filter(e => e !== email);
        else reply.likedBy.push(email);
        reply.likes = reply.likedBy.length;
        problem.markModified('comments');
      } else {
        const comment = problem.comments.find(c => c.commentId === commentId);
        comment.likedBy = comment.likedBy || [];
        if (comment.likedBy.includes(email)) comment.likedBy = comment.likedBy.filter(e => e !== email);
        else comment.likedBy.push(email);
        comment.likes = comment.likedBy.length;
        problem.markModified('comments');
      }
      await problem.save();
    }

    res.status(200).json(problem);
  } catch (err) {
    console.error("Error liking comment/reply:", err);
    res.status(500).json({ message: "Failed to like comment/reply" });
  }
});

// ✅ Delete a single problem by problemId
router.delete("/problems/:problemId", async (req, res) => {
  try {
    const { problemId } = req.params;
    const { email } = req.body;

    if (!email) return res.status(400).json({ message: "Email is required" });

    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: problemId });
    } else {
      problem = await Problem.findOne({ problemId: problemId });
    }

    if (!problem) return res.status(404).json({ message: "Problem not found" });

    const isOwner = problem.addedByEmail === email;
    const isCollaborator = problem.collaborators && problem.collaborators.includes(email);

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: "You are not allowed to delete this problem" });
    }

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.deleteOne('problems', { problemId: problemId });
    } else {
      await Problem.deleteOne({ problemId: problemId });
    }

    res.status(200).json({ message: "Problem deleted successfully" });
  } catch (error) {
    console.error("Error deleting problem:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});
// ✅ Update a problem by problemId (only owner can update)
router.put("/problems/:id/:email", upload.single("image"), async (req, res) => {
  try {
    const { id, email } = req.params;

    if (!email) return res.status(400).json({ message: "User email is required" });

    let problem;
    if (process.env.DEMO_MODE === 'true') {
      problem = jsonDb.findOne('problems', { problemId: id });
    } else {
      problem = await Problem.findOne({ problemId: id });
    }

    if (!problem) return res.status(404).json({ message: "Problem not found" });

    const isOwner = problem.addedByEmail === email;
    const isCollaborator = problem.collaborators && problem.collaborators.includes(email);

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: "You are not allowed to edit this problem" });
    }

    let imageUrl = problem.image;
    if (req.file) {
      imageUrl = await uploadToCloudinary(req.file.buffer, "problems");
    }

    let formattedCollaborators = problem.collaborators;
    if (req.body.collaborators !== undefined) {
      const collabArray = Array.isArray(req.body.collaborators) ? req.body.collaborators : JSON.parse(req.body.collaborators || '[]');
      formattedCollaborators = collabArray
        .filter(e => e && e.trim())
        .map(e => e.trim())
        .filter(e => e.endsWith('@vnrvjiet.in'));
    }

    const updatedData = {
      title: req.body.title || problem.title,
      briefparagraph: req.body.briefparagraph || problem.briefparagraph,
      description: req.body.description || problem.description,
      marketSize: req.body.marketSize || problem.marketSize,
      existingSolutions: req.body.existingSolutions || problem.existingSolutions,
      currentGaps: req.body.currentGaps || problem.currentGaps,
      targetCustomers: req.body.targetCustomers || problem.targetCustomers,
      background: req.body.background || problem.background,
      scalability: req.body.scalability || problem.scalability,
      collaborators: formattedCollaborators,
      tags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : JSON.parse(req.body.tags || '[]')) : problem.tags,
      image: imageUrl,
      updatedAt: new Date()
    };

    let updatedProblem;
    if (process.env.DEMO_MODE === 'true') {
      updatedProblem = jsonDb.updateOne('problems', { problemId: id }, updatedData);
    } else {
      updatedProblem = await Problem.findOneAndUpdate(
        { problemId: id },
        { $set: updatedData },
        { new: true }
      );
    }

    res.status(200).json(updatedProblem);
  } catch (error) {
    console.error("Error updating problem:", error);
    res.status(500).json({ message: "Failed to update problem" });
  }
});

// -------------------- DUPLICATE DETECTION HELPERS --------------------

function calculateAdvancedSimilarity(text1, text2) {
  const normalize = (text) => text.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const norm1 = normalize(text1);
  const norm2 = normalize(text2);
  const jaccardScore = calculateJaccardSimilarity(norm1, norm2);
  const cosineScore = calculateCosineSimilarity(norm1, norm2);
  const levenshteinScore = calculateLevenshteinSimilarity(norm1, norm2);
  return Math.round(Math.max(jaccardScore, cosineScore, levenshteinScore) * 100) / 100;
}

function calculateTitleDescriptionSimilarity(title1, brief1, title2, brief2) {
  return Math.max(calculateAdvancedSimilarity(title1, title2), calculateAdvancedSimilarity(brief1, brief2));
}

function calculateJaccardSimilarity(text1, text2) {
  const getWords = (text) => new Set(text.split(/\s+/).filter(word => word.length > 3 && !['that', 'this', 'with', 'from', 'they', 'have', 'been', 'were'].includes(word)));
  const words1 = getWords(text1);
  const words2 = getWords(text2);
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  return union.size === 0 ? 0 : intersection.size / union.size;
}

function calculateCosineSimilarity(text1, text2) {
  const getWordFreq = (text) => {
    const words = text.split(/\s+/).filter(word => word.length > 2);
    const freq = {};
    words.forEach(word => { freq[word] = (freq[word] || 0) + 1; });
    return freq;
  };
  const freq1 = getWordFreq(text1);
  const freq2 = getWordFreq(text2);
  const allWords = new Set([...Object.keys(freq1), ...Object.keys(freq2)]);
  let dotProduct = 0, norm1 = 0, norm2 = 0;
  allWords.forEach(word => {
    const f1 = freq1[word] || 0;
    const f2 = freq2[word] || 0;
    dotProduct += f1 * f2;
    norm1 += f1 * f1;
    norm2 += f2 * f2;
  });
  return (norm1 === 0 || norm2 === 0) ? 0 : dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

function calculateLevenshteinSimilarity(text1, text2) {
  const matrix = [];
  const len1 = text1.length, len2 = text2.length;
  if (len1 === 0 || len2 === 0) return 0;
  for (let i = 0; i <= len2; i++) matrix[i] = [i];
  for (let j = 0; j <= len1; j++) matrix[0][j] = j;
  for (let i = 1; i <= len2; i++) {
    for (let j = 1; j <= len1; j++) {
      if (text2.charAt(i - 1) === text1.charAt(j - 1)) matrix[i][j] = matrix[i - 1][j - 1];
      else matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
    }
  }
  return (Math.max(len1, len2) - matrix[len2][len1]) / Math.max(len1, len2);
}

// ✅ Check for duplicate problems
router.post("/check-duplicates", async (req, res) => {
  try {
    const { title, briefparagraph } = req.body;

    if (!title || !briefparagraph) {
      return res.status(400).json({ message: "Title and brief paragraph are required" });
    }

    let allProblems;
    if (process.env.DEMO_MODE === 'true') {
      allProblems = jsonDb.find('problems');
    } else {
      allProblems = await Problem.find({}, {
        problemId: 1, title: 1, briefparagraph: 1, addedByName: 1, createdAt: 1, upvotes: 1
      });
    }

    const similarities = allProblems.map(problem => {
      const similarity = calculateTitleDescriptionSimilarity(
        title, briefparagraph, problem.title, problem.briefparagraph
      );

      return {
        problemId: problem.problemId,
        title: problem.title,
        briefparagraph: problem.briefparagraph.length > 150
          ? problem.briefparagraph.substring(0, 150) + '...'
          : problem.briefparagraph,
        addedByName: problem.addedByName,
        createdAt: problem.createdAt,
        upvotes: problem.upvotes,
        similarity: Math.round(similarity * 100)
      };
    })
      .filter(item => item.similarity >= 60)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3);

    res.status(200).json({
      duplicates: similarities,
      stats: {
        totalProblems: allProblems.length,
        processingTime: 0, // Simplified for now
        threshold: 60
      }
    });

  } catch (error) {
    console.error("❌ Error checking duplicates:", error);
    res.status(500).json({ message: "Failed to check duplicates" });
  }
});


module.exports = router;
