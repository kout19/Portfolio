const mongoose = require('mongoose');

const BUCKET_NAME = 'resumes';

function getBucket() {
  const database = mongoose.connection.db;
  if (!database) {
    throw new Error('MongoDB is not connected');
  }
  return new mongoose.mongo.GridFSBucket(database, { bucketName: BUCKET_NAME });
}

function storeResume(buffer, metadata) {
  return new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStream('Kefyalew_Kindie_Resume.pdf', {
      contentType: 'application/pdf',
      metadata,
    });
    stream.once('error', reject);
    stream.once('finish', () => resolve(stream.id));
    stream.end(buffer);
  });
}

function findStoredResume(storageId) {
  return getBucket().find({ _id: storageId }).next();
}

function openResumeStream(storageId) {
  return getBucket().openDownloadStream(storageId);
}

function deleteStoredResume(storageId) {
  return getBucket().delete(storageId);
}

module.exports = {
  deleteStoredResume,
  findStoredResume,
  openResumeStream,
  storeResume,
};
