import type { Express } from "express";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

/**
 * Object storage routes using Supabase Storage.
 *
 * Upload flow:
 * 1. POST /api/uploads/request-url  → get a signed upload URL
 * 2. Client uploads directly to Supabase signed URL (PUT)
 * 3. GET /objects/:objectPath(*)    → serve/proxy the file
 */
export function registerObjectStorageRoutes(app: Express): void {
  const objectStorageService = new ObjectStorageService();

  /**
   * Request a presigned URL for file upload.
   * Body: { name, size, contentType }
   * Response: { uploadURL, objectPath, metadata }
   */
  app.post("/api/uploads/request-url", async (req, res) => {
    try {
      const { name, size, contentType } = req.body;

      if (!name) {
        return res.status(400).json({ error: "Missing required field: name" });
      }

      const { signedUrl, objectPath } = await objectStorageService.getObjectEntityUploadURL();

      res.json({
        uploadURL: signedUrl,
        objectPath,
        metadata: { name, size, contentType },
      });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  /**
   * Serve uploaded objects.
   * GET /objects/:objectPath(*)
   */
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const params = req.params as Record<string, string | undefined>;
      const objectPath = params["objectPath(*)"] || params.objectPath;
      if (!objectPath) {
        return res.status(400).json({ error: "Missing object path" });
      }
      await objectStorageService.downloadObject(objectPath, res);
    } catch (error) {
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Object not found" });
      }
      console.error("Error serving object:", error);
      return res.status(500).json({ error: "Failed to serve object" });
    }
  });

  /**
   * Get a signed download URL for a private object.
   * GET /api/uploads/signed-url?path=uploads/uuid
   */
  app.get("/api/uploads/signed-url", async (req, res) => {
    try {
      const objectPath = req.query.path as string;
      if (!objectPath) {
        return res.status(400).json({ error: "Missing path parameter" });
      }
      const signedUrl = await objectStorageService.getSignedDownloadUrl(objectPath);
      res.json({ signedUrl });
    } catch (error) {
      console.error("Error generating signed URL:", error);
      res.status(500).json({ error: "Failed to generate signed URL" });
    }
  });
}
