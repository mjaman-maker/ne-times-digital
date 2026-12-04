import imageCompression from "browser-image-compression";
import {
  connectStorageEmulator,
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from "firebase/storage";
import { app, useEmulators } from "./firebase";

// Storage is only needed in the CMS, so it is set up here rather than in firebase.ts.
const storage = getStorage(app);
if (useEmulators) connectStorageEmulator(storage, "127.0.0.1", 9199);

const MAX_BYTES = 5 * 1024 * 1024;

export interface UploadedImage {
  url: string;
  path: string;
}

/**
 * Resize (max 1600px) and convert an image to WebP in the browser, then upload
 * it under public/<folder>/. GIFs are uploaded as-is to keep animation.
 */
export async function uploadImage(file: File, folder: string): Promise<UploadedImage> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  let blob: Blob = file;
  let ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  if (file.type !== "image/gif" && file.type !== "image/svg+xml") {
    blob = await imageCompression(file, {
      maxWidthOrHeight: 1600,
      maxSizeMB: 0.6,
      fileType: "image/webp",
      initialQuality: 0.82,
      useWebWorker: true,
    });
    ext = "webp";
  }
  if (blob.size > MAX_BYTES) throw new Error("Image is too large (max 5 MB after compression).");
  const base = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40);
  const path = `public/${folder}/${Date.now()}-${base || "image"}.${ext}`;
  const objectRef = ref(storage, path);
  await uploadBytes(objectRef, blob, {
    contentType: ext === "webp" ? "image/webp" : file.type,
    cacheControl: "public, max-age=31536000, immutable",
  });
  return { url: await getDownloadURL(objectRef), path };
}

export async function deleteImage(path: string | undefined) {
  if (!path) return;
  try {
    await deleteObject(ref(storage, path));
  } catch (err) {
    console.warn("Could not delete image", path, err);
  }
}
