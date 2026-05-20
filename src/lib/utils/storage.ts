import { AppError } from "./error";

export interface UploadOptions {
  maxSizeBytes?: number;
  allowedMimeTypes?: string[];
}

export interface UploadResult {
  storageKey: string;
  publicUrl: string;
  fileSize: number;
  mimeType: string;
  fileName: string;
}

export interface StorageProvider {
  /**
   * Uploads a file buffer to the storage service after validating limits.
   */
  upload(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
    options?: UploadOptions
  ): Promise<UploadResult>;

  /**
   * Deletes a file from the storage service.
   */
  delete(storageKey: string): Promise<void>;
}

// Default limits
export const DEFAULT_MAX_SIZE = 10 * 1024 * 1024; // 10MB
export const DEFAULT_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
];

/**
 * Mock / Local development storage provider implementation.
 * Performs all checks and simulates upload.
 */
export class MockStorageProvider implements StorageProvider {
  async upload(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const maxSizeBytes = options?.maxSizeBytes ?? DEFAULT_MAX_SIZE;
    const allowedMimeTypes = options?.allowedMimeTypes ?? DEFAULT_ALLOWED_TYPES;

    // Validate size limit
    if (fileBuffer.length > maxSizeBytes) {
      throw new AppError(
        `File size exceeds limit of ${maxSizeBytes / 1024 / 1024}MB`,
        "FILE_SIZE_LIMIT_EXCEEDED",
        400
      );
    }

    // Validate MIME type
    if (!allowedMimeTypes.includes(mimeType)) {
      throw new AppError(
        `File type '${mimeType}' is not allowed`,
        "FILE_TYPE_NOT_ALLOWED",
        400
      );
    }

    // Generate unique storage key and mock url
    const timestamp = Date.now();
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
    const storageKey = `uploads/${timestamp}-${cleanFileName}`;
    const publicUrl = `https://mock-storage.stitchit.internal/${storageKey}`;

    return {
      storageKey,
      publicUrl,
      fileSize: fileBuffer.length,
      mimeType,
      fileName,
    };
  }

  async delete(storageKey: string): Promise<void> {
    console.log(`[Storage] Simulating deletion of file: ${storageKey}`);
  }
}

// Global default storage provider instance
export const storage: StorageProvider = new MockStorageProvider();
