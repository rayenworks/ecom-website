const multer = require('multer');
const imageStore = require('../services/imageStore');

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
];

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_FILES_COUNT = 10;

function imageFileFilter(req, file, cb) {
  let isAllowed = false;

  for (let i = 0; i < ALLOWED_MIME_TYPES.length; i++) {
    if (file.mimetype === ALLOWED_MIME_TYPES[i]) {
      isAllowed = true;
      break;
    }
  }

  if (isAllowed) {
    cb(null, true);
  } else {
    const error = new Error('Only JPG, PNG, WEBP, and GIF image files are allowed.');
    error.statusCode = 400;
    cb(error, false);
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_COUNT
  },
  fileFilter: imageFileFilter
});

function checkImageContent(req, res, next) {
  const files = req.files || [];
  if (files.every(function (file) { return imageStore.getExtension(file.buffer) !== null; })) {
    return next();
  }
  res.status(400).json({ message: 'One of the files is not a real image.' });
}

const uploadProductImages = [upload.array('images', MAX_FILES_COUNT), checkImageContent];

module.exports = uploadProductImages;
