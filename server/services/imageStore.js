const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const PUBLIC_PREFIX = '/images/products/';
const FOLDER = path.join(__dirname, '../../images/products');

function getExtension(buffer) {
  const hex = buffer.subarray(0, 12).toString('hex');
  if (hex.startsWith('ffd8ff')) return '.jpg';
  if (hex.startsWith('89504e470d0a1a0a')) return '.png';
  if (hex.startsWith('47494638')) return '.gif';
  if (/^52494646.{8}57454250/.test(hex)) return '.webp';
  return null;
}

async function saveImage(buffer) {
  const name = crypto.randomUUID() + getExtension(buffer);
  await fs.mkdir(FOLDER, { recursive: true });
  await fs.writeFile(path.join(FOLDER, name), buffer);
  return PUBLIC_PREFIX + name;
}

function deleteImages(urls) {
  const local = urls.filter(function (url) {
    return url.startsWith(PUBLIC_PREFIX);
  });
  return Promise.allSettled(local.map(function (url) {
    return fs.unlink(path.join(FOLDER, path.basename(url)));
  }));
}

module.exports = {
  getExtension: getExtension,
  saveImage: saveImage,
  deleteImages: deleteImages
};
