const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const Idea = require('../models/Ideas');
const Problem = require('../models/Problems');
const upload = require('../middlewares/upload');
const { uploadToCloudinary } = require('../utils/cloudinary');
const jsonDb = require('../utils/jsonDb');

router.use(express.json());

// Get all ideas
router.get('/ideas', async (req, res) => {
  try {
    let ideas;
    if (process.env.DEMO_MODE === 'true') {
      ideas = jsonDb.find('ideas').map(i => ({
        ...i,
        upvotedBy: i.upvotedBy || [],
        comments: i.comments || []
      }));
    } else {
      ideas = await Idea.find();
    }
    res.json(ideas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching ideas", error: err.message });
  }
});

// Get ideas related to a specific problem
router.get('/ideas/problem/:problemId', async (req, res) => {
  try {
    let ideas;
    if (process.env.DEMO_MODE === 'true') {
      ideas = jsonDb.find('ideas', { relatedProblemId: req.params.problemId }).map(i => ({
        ...i,
        upvotedBy: i.upvotedBy || [],
        comments: i.comments || []
      }));
    } else {
      ideas = await Idea.find({ relatedProblemId: req.params.problemId });
    }
    res.json(ideas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching related ideas", error: err.message });
  }
});

// Helper function to filter links and attachments based on access control
const filterContentBasedOnAccess = (idea, userEmail) => {
  if (!idea.links && !idea.attachments) return idea;

  const filteredIdea = { ...idea };

  // Filter links
  if (idea.links) {
    filteredIdea.links = idea.links.filter(link => {
      // Public links are visible to everyone
      if (link.accessLevel === 'public') return true;

      // Private links are visible only to the creator and team members
      if (link.accessLevel === 'private') {
        if (userEmail === idea.addedByEmail) return true;
        if (idea.team && idea.team.some(member => member.email === userEmail)) return true;
        if (idea.collaborators && idea.collaborators.includes(userEmail)) return true;
        return false;
      }

      return false;
    });
  }

  // Filter attachments
  if (idea.attachments) {
    filteredIdea.attachments = idea.attachments.filter(attachment => {
      // Public attachments are visible to everyone
      if (attachment.accessLevel === 'public') return true;

      // Private attachments are visible only to the creator and team members
      if (attachment.accessLevel === 'private') {
        if (userEmail === idea.addedByEmail) return true;
        if (idea.team && idea.team.some(member => member.email === userEmail)) return true;
        if (idea.collaborators && idea.collaborators.includes(userEmail)) return true;
        return false;
      }

      return false;
    });
  }

  return filteredIdea;
};

// Get a specific idea
router.get('/ideas/:ideaId', async (req, res) => {
  try {
    const userEmail = req.query.userEmail || req.headers['user-email'];

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
      if (idea) idea = idea.toObject();
    }

    if (idea) {
      idea = filterContentBasedOnAccess(idea, userEmail);
      return res.json(idea);
    }

    return res.status(404).json({ message: "Idea not found" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching idea", error: err.message });
  }
});

// Create new idea
router.post('/idea', upload.fields([
  { name: 'titleImage', maxCount: 1 },
  { name: 'teamImages', maxCount: 10 },
  { name: 'attachments', maxCount: 20 }
]), async (req, res) => {
  console.log('🚀 POST /idea route hit');
  console.log('📝 Request body:', req.body);
  console.log('📁 Request files:', req.files);
  console.log('🔍 Request headers:', req.headers);

  try {
    console.log('✅ Starting idea creation process...');
    console.log('🔍 Extracting data from request body...');
    const {
      title,
      description,
      relatedProblemId,
      stage,
      mentor,
      contact,
      targetCustomers,
      addedByName,
      addedByEmail,
      team,
      links,
      attachmentMetadata
    } = req.body;

    console.log('📊 Extracted data:', {
      title,
      description,
      relatedProblemId,
      stage,
      mentor,
      contact,
      targetCustomers,
      addedByName,
      addedByEmail,
      teamType: typeof team,
      linksType: typeof links,
      attachmentMetadataType: typeof attachmentMetadata
    });

    console.log('📋 Parsing team members...');
    // Parse team members if sent as string
    let teamMembers = team;
    if (typeof team === 'string') {
      try {
        teamMembers = JSON.parse(team);
        console.log('✅ Team members parsed:', teamMembers);
      } catch (error) {
        console.log('⚠️ Error parsing team members:', error);
        teamMembers = [];
      }
    }

    // Upload title image if provided
    let titleImageUrl = '';
    if (req.files && req.files.titleImage && req.files.titleImage[0]) {
      try {
        titleImageUrl = await uploadToCloudinary(req.files.titleImage[0].buffer, 'idea_images');
      } catch (error) {
        console.error("📸 Cloudinary upload error:", error);
      }
    }

    // Process links
    let linksData = [];
    if (links) {
      try {
        const parsedLinks = typeof links === 'string' ? JSON.parse(links) : links;
        linksData = (Array.isArray(parsedLinks) ? parsedLinks : []).map(link => ({
          title: link.title,
          url: link.url,
          description: link.description || '',
          accessLevel: link.accessLevel || 'public',
          addedBy: addedByEmail,
          addedAt: new Date()
        }));
      } catch (error) {
        console.error('⚠️ Error parsing links:', error);
      }
    }

    // Process file attachments
    let attachmentsData = [];
    if (req.files && req.files.attachments) {
      for (let i = 0; i < req.files.attachments.length; i++) {
        const file = req.files.attachments[i];
        try {
          const secure_url = await uploadToCloudinary(file.buffer, 'idea_attachments');

          let attachmentMeta = {};
          if (attachmentMetadata) {
            try {
              const attachmentsArray = typeof attachmentMetadata === 'string' ? JSON.parse(attachmentMetadata) : attachmentMetadata;
              attachmentMeta = attachmentsArray[i] || {};
            } catch (error) { }
          }

          attachmentsData.push({
            name: attachmentMeta.name || file.originalname,
            url: secure_url,
            type: file.mimetype,
            size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
            accessLevel: attachmentMeta.accessLevel || 'public',
            uploadedBy: addedByEmail,
            uploadedAt: new Date()
          });
        } catch (error) {
          console.error("❌ Cloudinary upload error for attachment:", error);
        }
      }
    }

    // Create a new idea
    const ideaData = {
      ideaId: uuidv4(),
      title,
      description,
      titleImage: titleImageUrl,
      relatedProblemId,
      stage: parseInt(stage) || 1,
      mentor,
      contact,
      targetCustomers,
      team: teamMembers,
      links: linksData,
      attachments: attachmentsData,
      upvotes: 0,
      upvotedBy: [],
      comments: [],
      addedByName,
      addedByEmail,
      tags: [],
      createdAt: new Date()
    };

    let savedIdea;
    if (process.env.DEMO_MODE === 'true') {
      savedIdea = jsonDb.insertOne('ideas', ideaData);
    } else {
      const newIdea = new Idea(ideaData);
      savedIdea = await newIdea.save();
    }

    res.status(201).json(savedIdea);
  } catch (err) {
    console.error('❌ Error creating idea:', err);
    res.status(500).json({ message: "Error creating idea", error: err.message });
  }
});

// Update idea
router.put('/idea/:ideaId', upload.array('teamImages'), async (req, res) => {
  try {
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }

    if (!idea) return res.status(404).json({ message: "Idea not found" });
    if (idea.addedByEmail !== req.body.email) return res.status(403).json({ message: "Unauthorized" });

    const updates = {
      title: req.body.title || idea.title,
      description: req.body.description || idea.description,
      relatedProblemId: req.body.relatedProblemId || idea.relatedProblemId,
      stage: req.body.stage ? parseInt(req.body.stage) : idea.stage,
      mentor: req.body.mentor || idea.mentor,
      contact: req.body.contact || idea.contact,
      targetCustomers: req.body.targetCustomers || idea.targetCustomers,
      updatedAt: new Date()
    };

    if (req.body.team) {
      try {
        updates.team = typeof req.body.team === 'string' ? JSON.parse(req.body.team) : req.body.team;
      } catch (e) { }
    }

    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, updates);
    } else {
      Object.assign(idea, updates);
      await idea.save();
    }
    res.json(idea);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating", error: err.message });
  }
});

// Delete idea
router.delete('/idea/:ideaId', async (req, res) => {
  try {
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });
    if (idea.addedByEmail !== req.body.email) return res.status(403).json({ message: "Unauthorized" });

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.deleteOne('ideas', { ideaId: req.params.ideaId });
    } else {
      await Idea.deleteOne({ ideaId: req.params.ideaId });
    }
    res.json({ message: "Idea deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error deleting", error: err.message });
  }
});

// Upvote an idea
router.post('/idea/:ideaId/upvote', async (req, res) => {
  try {
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const userEmail = req.body.email;
    if (!userEmail) return res.status(400).json({ message: "Email is required" });

    const upvotedBy = idea.upvotedBy || [];
    const hasUpvoted = upvotedBy.includes(userEmail);

    if (hasUpvoted) {
      idea.upvotedBy = upvotedBy.filter(email => email !== userEmail);
      idea.upvotes = Math.max(0, (idea.upvotes || 0) - 1);
    } else {
      idea.upvotedBy = [...upvotedBy, userEmail];
      idea.upvotes = (idea.upvotes || 0) + 1;
    }

    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { upvotedBy: idea.upvotedBy, upvotes: idea.upvotes });
    } else {
      await idea.save();
    }
    res.json(idea);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error upvoting", error: err.message });
  }
});

// Add comment to an idea
router.post('/idea/:ideaId/comment', async (req, res) => {
  try {
    const { comment, name, email } = req.body;
    if (!comment || !name || !email) return res.status(400).json({ message: "Comment, name, and email are required" });

    const newComment = {
      _id: uuidv4(),
      author: name,
      content: comment,
      email: email,
      createdAt: new Date(),
      likes: [],
      replies: []
    };

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
      if (!idea) return res.status(404).json({ message: "Idea not found" });
      const comments = idea.comments || [];
      comments.push(newComment);
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { comments });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
      if (!idea) return res.status(404).json({ message: "Idea not found" });
      idea.comments.push(newComment);
      await idea.save();
    }
    res.json(newComment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error adding comment", error: err.message });
  }
});

// Get all comments for an idea
router.get('/ideas/:ideaId/comments', async (req, res) => {
  try {
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });
    res.json(idea.comments || []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching comments", error: err.message });
  }
});

// Add a comment to an idea (Alternative route)
router.post('/ideas/:ideaId/comments', async (req, res) => {
  try {
    const { author, content, email } = req.body;
    const newComment = {
      _id: uuidv4(),
      author, content, email,
      createdAt: new Date(),
      likes: [],
      replies: []
    };

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
      if (!idea) return res.status(404).json({ message: "Idea not found" });
      const comments = idea.comments || [];
      comments.push(newComment);
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { comments });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
      if (!idea) return res.status(404).json({ message: "Idea not found" });
      idea.comments.push(newComment);
      await idea.save();
    }
    res.status(201).json(newComment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error adding comment", error: err.message });
  }
});

// Like a comment
router.post('/ideas/:ideaId/comments/:commentId/like', async (req, res) => {
  try {
    const { email } = req.body;
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const comments = idea.comments || [];
    const comment = comments.find(c => c._id === req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    if (!comment.likes) comment.likes = [];
    const likeIndex = comment.likes.indexOf(email);
    if (likeIndex > -1) comment.likes.splice(likeIndex, 1);
    else comment.likes.push(email);

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { comments });
    } else {
      idea.markModified('comments');
      await idea.save();
    }
    res.json(comment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error liking comment", error: err.message });
  }
});

// Add a reply to a comment
router.post('/ideas/:ideaId/comments/:commentId/replies', async (req, res) => {
  try {
    const { author, content, email } = req.body;
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const comments = idea.comments || [];
    const comment = comments.find(c => c._id === req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const newReply = {
      _id: uuidv4(),
      author, content, email,
      createdAt: new Date(),
      likes: []
    };

    if (!comment.replies) comment.replies = [];
    comment.replies.push(newReply);

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { comments });
    } else {
      idea.markModified('comments');
      await idea.save();
    }
    res.status(201).json(comment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error adding reply", error: err.message });
  }
});

// Add attachment to an idea
router.post('/ideas/:ideaId/attachments', upload.single('file'), async (req, res) => {
  try {
    const { name, type } = req.body;
    const userEmail = req.body.email;

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }

    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const canEdit = userEmail === idea.addedByEmail ||
      (idea.team && idea.team.some(member => member.email === userEmail)) ||
      (idea.collaborators && idea.collaborators.includes(userEmail));

    if (!canEdit) return res.status(403).json({ message: "Unauthorized" });

    let fileUrl = '';
    let fileSize = '';

    if (req.file) {
      fileUrl = await uploadToCloudinary(req.file.buffer, 'idea_attachments');
      fileSize = `${(req.file.size / (1024 * 1024)).toFixed(1)} MB`;
    }

    const newAttachment = {
      name: name || req.file?.originalname || 'Attachment',
      url: fileUrl,
      type: type || req.file?.mimetype || 'application/octet-stream',
      size: fileSize,
      uploadedBy: userEmail,
      uploadedAt: new Date()
    };

    const attachments = idea.attachments || [];
    attachments.push(newAttachment);

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { attachments });
    } else {
      idea.attachments = attachments;
      await idea.save();
    }
    res.status(201).json(newAttachment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error adding attachment", error: err.message });
  }
});

// Delete attachment from an idea
router.delete('/ideas/:ideaId/attachments/:attachmentIndex', async (req, res) => {
  try {
    const userEmail = req.body.email;
    const attachmentIndex = parseInt(req.params.attachmentIndex);

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const attachments = idea.attachments || [];
    if (attachmentIndex >= attachments.length) return res.status(404).json({ message: "Attachment not found" });

    const attachment = attachments[attachmentIndex];
    const canDelete = userEmail === idea.addedByEmail || userEmail === attachment.uploadedBy ||
      (idea.team && idea.team.some(member => member.email === userEmail));

    if (!canDelete) return res.status(403).json({ message: "Unauthorized" });

    attachments.splice(attachmentIndex, 1);

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { attachments });
    } else {
      idea.attachments = attachments;
      await idea.save();
    }
    res.json({ message: "Attachment deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error deleting attachment", error: err.message });
  }
});

// Add link to an idea
router.post('/ideas/:ideaId/links', async (req, res) => {
  try {
    const { title, description, url, accessLevel } = req.body;
    const userEmail = req.body.email;

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const canEdit = userEmail === idea.addedByEmail ||
      (idea.team && idea.team.some(member => member.email === userEmail)) ||
      (idea.collaborators && idea.collaborators.includes(userEmail));

    if (!canEdit) return res.status(403).json({ message: "Unauthorized" });

    const newLink = {
      title, description, url,
      accessLevel: accessLevel || 'public',
      addedBy: userEmail,
      addedAt: new Date()
    };

    const links = idea.links || [];
    links.push(newLink);

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { links });
    } else {
      idea.links = links;
      await idea.save();
    }
    res.status(201).json(newLink);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error adding link", error: err.message });
  }
});

// Update link in an idea
router.put('/ideas/:ideaId/links/:linkIndex', async (req, res) => {
  try {
    const { title, description, url, accessLevel } = req.body;
    const userEmail = req.body.email;
    const linkIndex = parseInt(req.params.linkIndex);

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const links = idea.links || [];
    if (linkIndex >= links.length) return res.status(404).json({ message: "Link not found" });

    const link = links[linkIndex];
    if (userEmail !== idea.addedByEmail && userEmail !== link.addedBy && !(idea.team && idea.team.some(m => m.email === userEmail))) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    if (title) link.title = title;
    if (description) link.description = description;
    if (url) link.url = url;
    if (accessLevel) link.accessLevel = accessLevel;
    link.updatedAt = new Date();

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { links });
    } else {
      idea.markModified('links');
      await idea.save();
    }
    res.json(link);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating link", error: err.message });
  }
});

// Delete link from an idea
router.delete('/ideas/:ideaId/links/:linkIndex', async (req, res) => {
  try {
    const userEmail = req.body.email;
    const linkIndex = parseInt(req.params.linkIndex);

    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.ideaId });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.ideaId });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const links = idea.links || [];
    if (linkIndex >= links.length) return res.status(404).json({ message: "Link not found" });

    const link = links[linkIndex];
    if (userEmail !== idea.addedByEmail && userEmail !== link.addedBy && !(idea.team && idea.team.some(m => m.email === userEmail))) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    links.splice(linkIndex, 1);

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.ideaId }, { links });
    } else {
      idea.links = links;
      await idea.save();
    }
    res.json({ message: "Link deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error deleting link", error: err.message });
  }
});

// Update idea startup status
router.put('/idea/:id/startup-status', async (req, res) => {
  try {
    const { isStartupWorthy, worthinessLevel, evaluatedAt, hasStartupCreated } = req.body;
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.id });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.id });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });

    const startupStatus = {
      isWorthy: isStartupWorthy !== undefined ? isStartupWorthy : idea.startupStatus?.isWorthy || false,
      level: worthinessLevel || idea.startupStatus?.level,
      evaluatedAt: evaluatedAt || idea.startupStatus?.evaluatedAt || new Date(),
      hasStartupCreated: hasStartupCreated !== undefined ? hasStartupCreated : idea.startupStatus?.hasStartupCreated || false
    };

    if (process.env.DEMO_MODE === 'true') {
      jsonDb.updateOne('ideas', { ideaId: req.params.id }, { startupStatus });
    } else {
      idea.startupStatus = startupStatus;
      await idea.save();
    }
    res.json({ message: "Startup status updated", startupStatus });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating", error: err.message });
  }
});

// Test endpoint for startup status
router.get('/idea/:id/startup-status', async (req, res) => {
  try {
    let idea;
    if (process.env.DEMO_MODE === 'true') {
      idea = jsonDb.findOne('ideas', { ideaId: req.params.id });
    } else {
      idea = await Idea.findOne({ ideaId: req.params.id });
    }
    if (!idea) return res.status(404).json({ message: "Idea not found" });
    res.json({ ideaId: idea.ideaId, title: idea.title, startupStatus: idea.startupStatus || null, stage: idea.stage });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching", error: err.message });
  }
});

module.exports = router;
