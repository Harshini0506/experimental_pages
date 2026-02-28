const multer = require('multer');

// Use memory storage for Cloudinary
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // Increased to 5MB for PDFs and high quality images
  },
  fileFilter: (req, file, cb) => {
    const ext = file.originalname.split('.').pop().toLowerCase();

    if (file.fieldname === 'methodology' || file.fieldname === 'result' || file.fieldname === 'cover_poster') {
      if (!['jpg', 'jpeg', 'png'].includes(ext)) {
        return cb(new Error('Only JPG/PNG images are allowed'), false);
      }
    } else if (file.fieldname === 'pdf_poster') {
      if (ext !== 'pdf') {
        return cb(new Error('Only PDF files are allowed for posters'), false);
      }
    }
    cb(null, true);
  }
});

module.exports = upload;
