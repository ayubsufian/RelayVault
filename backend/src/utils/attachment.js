import ServiceError from './service-error.js';

export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_TOTAL_ATTACHMENT_BYTES = 20 * 1024 * 1024;

export const inspectAttachment = (bytes, name, errorCode = 'HANDOFF_ATTACHMENT_INVALID') => {
  if (!Buffer.isBuffer(bytes) || bytes.length < 1 || bytes.length > MAX_ATTACHMENT_BYTES) {
    throw new ServiceError('Choose a file up to 5 MB', errorCode);
  }
  const safeName = String(name || '').split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!safeName || Buffer.byteLength(safeName, 'utf8') > 255 || safeName.includes(':')) {
    throw new ServiceError('File names must be 1 to 255 bytes', errorCode);
  }
  const extension = safeName.toLowerCase().split('.').pop();
  let contentType;
  let allowedExtensions;
  if (bytes.length >= 5 && bytes.subarray(0, 5).toString('ascii') === '%PDF-') {
    contentType = 'application/pdf';
    allowedExtensions = ['pdf'];
  } else if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    contentType = 'image/png';
    allowedExtensions = ['png'];
  } else if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    contentType = 'image/jpeg';
    allowedExtensions = ['jpg', 'jpeg'];
  } else {
    throw new ServiceError('Use a PDF, PNG, or JPEG file', errorCode);
  }
  if (!allowedExtensions.includes(extension)) {
    throw new ServiceError('The file extension does not match its contents', errorCode);
  }
  return { name: safeName, contentType };
};
