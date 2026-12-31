// POD photos: local data-URL storage until CLOUDINARY_URL is set (integrations/providers.js uploadImage).
export const STORAGE_MODE=process.env.CLOUDINARY_URL?'cloudinary':'local-data-url';
