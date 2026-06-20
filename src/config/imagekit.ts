import ImageKit from 'imagekit';

const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

export const isImageKitConfigured = !!(publicKey && privateKey && urlEndpoint);

export const imagekit = isImageKitConfigured
  ? new ImageKit({
      publicKey: publicKey!,
      privateKey: privateKey!,
      urlEndpoint: urlEndpoint!,
    })
  : null;

if (!isImageKitConfigured) {
  console.warn('WARNING: ImageKit environment variables are missing. File uploads will return a mock local URL.');
}
