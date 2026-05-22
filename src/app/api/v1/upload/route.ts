import { withAuth } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import crypto from "crypto";

export const POST = withAuth(async (request, auth) => {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return errorResponse("No file uploaded or invalid file format", "VALIDATION_ERROR", 400);
    }

    // Validate MIME type - only allow standard images
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/jpg"];
    if (!allowedMimeTypes.includes(file.type)) {
      return errorResponse(
        `Invalid file type: ${file.type}. Only JPEG, PNG, WEBP, and GIF images are allowed.`,
        "VALIDATION_ERROR",
        400
      );
    }

    // Read the file as an arrayBuffer and convert it to a Buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Generate a secure unique filename
    const uuid = crypto.randomUUID();
    const cleanOriginalName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filename = `${uuid}-${cleanOriginalName}`;

    // Define the upload path
    const uploadDir = join(process.cwd(), "public", "uploads");
    
    // Ensure directory exists
    await mkdir(uploadDir, { recursive: true });

    // Save the file to the local path
    const filePath = join(uploadDir, filename);
    await writeFile(filePath, buffer);

    const publicUrl = `/uploads/${filename}`;
    const storageKey = `uploads/${filename}`;

    // Create the MediaAsset record in the database
    // We use a nil/empty UUID placeholder for entityId since the ServiceRequest hasn't been created yet.
    const mediaAsset = await prisma.mediaAsset.create({
      data: {
        entityType: "order_request",
        entityId: "00000000-0000-0000-0000-000000000000",
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: BigInt(file.size),
        storageProvider: "local",
        storageKey,
        publicUrl,
        uploadedBy: auth.user.id,
      },
    });

    return successResponse({
      id: mediaAsset.id,
      publicUrl: mediaAsset.publicUrl,
      fileName: mediaAsset.fileName,
      fileSizeBytes: Number(mediaAsset.fileSizeBytes), // Safe serialization
    }, 201);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});
