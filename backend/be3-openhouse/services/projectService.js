const { readDb, writeDb } = require('../models/jsonDb');

// Insert a new project
const addProject = (projectData, fileData, callback) => {
  const db = readDb();
  const newId = db.projects.length > 0 ? Math.max(...db.projects.map(p => p.id)) + 1 : 1;
  const project = {
    id: newId,
    ...projectData,
    ...fileData,
    comments_count: 0,
    votes_count: 0,
    created_at: new Date().toISOString()
  };

  db.projects.push(project);
  writeDb(db);
  callback(null, newId);
};

// Add comment to a project
const addComment = async (projectId, userName, commentText) => {
  const db = readDb();
  const newId = db.comments.length > 0 ? Math.max(...db.comments.map(c => c.id)) + 1 : 1;
  const comment = {
    id: newId,
    project_id: parseInt(projectId),
    user_name: userName,
    comment_text: commentText,
    created_at: new Date().toISOString()
  };

  db.comments.push(comment);
  writeDb(db);
  return 'Comment added successfully';
};

// Get projects by user
const getProjectByUser = (username, callback) => {
  const db = readDb();
  const userProjects = db.projects.filter(p => p.user_name === username);
  callback(null, userProjects);
};

// Get all projects with aggregated counts
const getAllProjects = (callback) => {
  const db = readDb();
  const projectsWithCounts = db.projects.map(p => {
    const agggr_comment_count = db.comments.filter(c => c.project_id === p.id).length;
    const aggr_upvote_count = db.votes.filter(v => v.project_id === p.id && v.vote_type === 'upvote').length;
    return { ...p, agggr_comment_count, aggr_upvote_count };
  });
  callback(null, projectsWithCounts);
};

// Get a project by ID
const getProjectById = (id, callback) => {
  const db = readDb();
  const project = db.projects.find(p => p.id === parseInt(id));
  callback(null, project);
};

// Update a project by ID
const updateProjectById = (id, projectData, fileData, callback) => {
  const db = readDb();
  const index = db.projects.findIndex(p => p.id === parseInt(id));
  if (index !== -1) {
    db.projects[index] = { ...db.projects[index], ...projectData, ...fileData };
    writeDb(db);
    callback(null, id);
  } else {
    callback(new Error('Project not found'));
  }
};

// Delete a project by ID
const deleteProjectById = (id) => {
  return new Promise((resolve, reject) => {
    const db = readDb();
    const initialLength = db.projects.length;
    db.projects = db.projects.filter(p => p.id !== parseInt(id));
    // Also cleanup related comments and votes
    db.comments = db.comments.filter(c => c.project_id !== parseInt(id));
    db.votes = db.votes.filter(v => v.project_id !== parseInt(id));

    writeDb(db);
    resolve(initialLength - db.projects.length);
  });
};

// Upvote a project
const upvoteProject = async (projectId, userName) => {
  const db = readDb();
  const existingVote = db.votes.find(v => v.project_id === parseInt(projectId) && v.user_name === userName);

  if (existingVote) {
    return 'Vote removed successfully';
  } else {
    const newId = db.votes.length > 0 ? Math.max(...db.votes.map(v => v.id)) + 1 : 1;
    db.votes.push({
      id: newId,
      project_id: parseInt(projectId),
      user_name: userName,
      vote_type: 'upvote',
      created_at: new Date().toISOString()
    });
    writeDb(db);
    return 'Upvote successful';
  }
};

// Remove vote from a project
const removeVote = async (projectId, userName) => {
  const db = readDb();
  const initialLength = db.votes.length;
  db.votes = db.votes.filter(v => !(v.project_id === parseInt(projectId) && v.user_name === userName));
  if (db.votes.length === initialLength) {
    throw new Error('User has not voted for this project');
  }
  writeDb(db);
  return `Vote removed for project ID: ${projectId} by ${userName}`;
};

// Remove a comment
const removeComment = async (commentId, userName) => {
  const db = readDb();
  const comment = db.comments.find(c => c.id === parseInt(commentId) && c.user_name === userName);
  if (!comment) {
    throw new Error('Comment not found or user is not authorized to delete this comment');
  }
  db.comments = db.comments.filter(c => c.id !== parseInt(commentId));
  writeDb(db);
  return `Comment with ID: ${commentId} removed successfully by ${userName}`;
};

// Get comments and upvotes for a project
const getProjectCommentsAndUpvotes = async (projectId) => {
  const db = readDb();
  const comments = db.comments.filter(c => c.project_id === parseInt(projectId)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const upvotes = db.votes.filter(v => v.project_id === parseInt(projectId) && v.vote_type === 'upvote').map(v => ({ user_name: v.user_name }));
  return { comments, upvotes };
};

module.exports = {
  addProject,
  getAllProjects,
  getProjectById,
  updateProjectById,
  deleteProjectById,
  getProjectByUser,
  addComment,
  upvoteProject,
  removeVote,
  removeComment,
  getProjectCommentsAndUpvotes
};
