const cloudinary = require('../config/cloudinary');

const DEFAULT_FOLDER = 'cookink';
const FOLDER_PATTERN = /^[a-zA-Z0-9/_-]+$/;

const buildFolder = (input) => {
  const raw = typeof input === 'string' ? input.trim() : '';
  const folder = raw || DEFAULT_FOLDER;
  if (!FOLDER_PATTERN.test(folder)) return null;
  if (folder.startsWith('/') || folder.includes('..')) return null;
  if (folder !== DEFAULT_FOLDER && !folder.startsWith(`${DEFAULT_FOLDER}/`)) return null;
  return folder;
};

const signUpload = (req, res) => {
  const folder = buildFolder(req.body?.folder);
  if (!folder) return res.status(400).json({ message: 'Invalid folder' });

  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = { timestamp, folder };

  if (
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET ||
    !process.env.CLOUDINARY_CLOUD_NAME
  ) {
    return res.status(500).json({ message: 'Cloudinary env not configured' });
  }

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET
  );

  return res.json({
    timestamp,
    signature,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    folder,
  });
};

module.exports = { signUpload };
