const projectService = require('../services/projectService');
const { uploadToCloudinary } = require('../utils/cloudinary');

const createProject = async (req, res) => {
  // Check if Cloudinary is configured
  if (!process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME === 'your_cloud_name') {
    return res.status(500).json({ error: "Cloudinary credentials not set in backend .env file. Please update your cloud_name, api_key, and api_secret." });
  }

  const { title, abstract, team_details, department, tags, domain, is_software, mentor_name, startup_potential, drive_link, user_name, phone_number } = req.body;

  try {
    const uploadPromises = [];
    const fileFields = ['methodology', 'result', 'cover_poster', 'pdf_poster'];
    const uploadedUrls = {};

    for (const field of fileFields) {
      if (req.files[field]) {
        const file = req.files[field][0];
        // Create a promise for each upload
        uploadPromises.push(
          uploadToCloudinary(file.buffer, 'openhouse_uploads').then(url => {
            uploadedUrls[field] = url;
          })
        );
      } else {
        uploadedUrls[field] = null;
      }
    }

    await Promise.all(uploadPromises);

    const projectData = { title, abstract, team_details, department, tags, domain, is_software, mentor_name, startup_potential, drive_link, user_name, phone_number };
    const fileData = {
      methodology: uploadedUrls.methodology,
      result: uploadedUrls.result,
      cover_poster: uploadedUrls.cover_poster,
      pdf_poster: uploadedUrls.pdf_poster
    };

    projectService.addProject(projectData, fileData, (err, projectId) => {
      if (err) {
        return res.status(500).send('Error saving project data');
      }
      res.status(200).json({
        id: projectId,
        ...projectData,
        ...fileData
      });
    });
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    res.status(500).json({ error: "Failed to upload files to cloud storage" });
  }
};


// Add a comment to a project
const addComment = async (req, res) => {
  const { id } = req.params;  // Extract project ID from the URL
  const { user_name, comment_text } = req.body;

  // Validate required fields
  if (!id || !user_name || !comment_text) {
    return res.status(400).json({ error: "Project ID, user name, and comment text are required" });
  }

  try {
    console.log('Validating data and preparing to add comment...');

    // Call the service to add the comment to the project
    const result = await projectService.addComment(id, user_name, comment_text);  // Await the result from the service

    console.log("Comment added successfully");

    // Respond with a success message
    res.status(200).json({ message: result });
  } catch (err) {
    console.error("Error processing comment job:", err);
    res.status(500).json({ error: "Error processing comment job" });
  }
};

// Get all projects
const getProjects = (req, res) => {
  console.log("level1: Fetching all projects with aggr counts")

  projectService.getAllProjects((err, projects) => {
    if (err) {
      return res.status(500).send('Error fetching projects');
    }
    res.status(200).json(projects);
  });
};

// Get project by ID
const getProject = (req, res) => {
  const { id } = req.params;
  projectService.getProjectById(id, (err, project) => {
    if (err) {
      return res.status(500).send('Error fetching project');
    }
    if (!project) {
      return res.status(404).send('Project not found');
    }
    res.status(200).json(project);
  });
};

const extractUsernameFromCookie = (req) => {
  // Check header first for demo mode support
  const headerUser = req.headers['user_name'] || req.headers['user-name'];
  if (headerUser) return headerUser;

  const cookies = req.headers.cookie;
  if (!cookies) return null;

  const cookiesArray = cookies.split(';');
  const userCookie = cookiesArray.find(cookie => cookie.trim().startsWith('user='));

  if (!userCookie) return null;

  const userCookieValue = userCookie.split('=')[1];
  const decodedUser = decodeURIComponent(userCookieValue);

  try {
    const userData = JSON.parse(decodedUser);
    return userData.email.split('@')[0];
  } catch (error) {
    console.error('Error parsing user cookie:', error);
    return null;
  }
};

const getProjectsByUserName = (req, res) => {
  const username = extractUsernameFromCookie(req);

  projectService.getProjectByUser(username, (err, projects) => {
    if (err) {
      return res.status(500).send('Error fetching projects for the user');
    }
    res.status(200).json(projects);
  });
};

const upvoteProject = async (req, res) => {
  const { id } = req.params;
  const { user_name } = req.body;

  if (!id || !user_name) {
    return res.status(400).json({ error: "Project ID and user name are required" });
  }

  try {
    const result = await projectService.upvoteProject(id, user_name);
    res.status(200).json({ message: result });
  } catch (err) {
    console.error("Error processing upvote:", err);
    res.status(500).json({ error: "Error processing upvote" });
  }
};

const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedCount = await projectService.deleteProjectById(id);
    if (deletedCount === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    return res.status(200).json({ message: 'Project successfully deleted' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'An error occurred while deleting the project' });
  }
};

const removeVote = async (req, res) => {
  const { id } = req.params;
  const { user_name } = req.body;

  if (!id || !user_name) {
    return res.status(400).json({ error: "Project ID and user name are required" });
  }

  try {
    const result = await projectService.removeVote(id, user_name);
    res.status(200).json({ message: result });
  } catch (err) {
    console.error("Error removing vote:", err);
    res.status(500).json({ error: "Error removing vote" });
  }
};

const removeComment = async (req, res) => {
  const { commentId } = req.params;
  const { user_name } = req.body;

  if (!commentId || !user_name) {
    return res.status(400).json({ error: "Comment ID and user name are required" });
  }

  try {
    const result = await projectService.removeComment(commentId, user_name);
    res.status(200).json({ message: result });
  } catch (err) {
    console.error("Error removing comment:", err);
    res.status(500).json({ error: "Error removing comment" });
  }
};

const getCommentsAndUpvotes = async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: "Project ID is required" });
  }

  try {
    const result = await projectService.getProjectCommentsAndUpvotes(id);
    res.status(200).json({ comments: result.comments, upvotes: result.upvotes });
  } catch (err) {
    console.error("Error fetching comments/upvotes:", err);
    res.status(500).json({ error: "Error fetching comments and upvotes" });
  }
};

module.exports = {
  createProject,
  getProjects,
  getProject,
  getProjectsByUserName,
  addComment,
  upvoteProject,
  deleteProject,
  removeVote,
  removeComment,
  getCommentsAndUpvotes
};

