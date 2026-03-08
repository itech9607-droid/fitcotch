import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";
import type { Response } from "express";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "uploads";

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.");
}

export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
  }
}

export class ObjectStorageService {
  // Generate a signed upload URL using Supabase Storage
  async getObjectEntityUploadURL(): Promise<{ signedUrl: string; objectPath: string }> {
    const objectId = randomUUID();
    const objectPath = `uploads/${objectId}`;

    const { data, error } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .createSignedUploadUrl(objectPath);

    if (error || !data) {
      throw new Error(`Failed to generate upload URL: ${error?.message}`);
    }

    return { signedUrl: data.signedUrl, objectPath };
  }

  // Get a signed download URL for an object
  async getSignedDownloadUrl(objectPath: string, expiresIn = 3600): Promise<string> {
    const { data, error } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(objectPath, expiresIn);

    if (error || !data) {
      throw new Error(`Object not found: ${error?.message}`);
    }

    return data.signedUrl;
  }

  // Stream/download an object to the Express response
  async downloadObject(objectPath: string, res: Response): Promise<void> {
    const { data, error } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .download(objectPath);

    if (error || !data) {
      throw new ObjectNotFoundError();
    }

    const buffer = Buffer.from(await data.arrayBuffer());
    res.set("Content-Type", data.type || "application/octet-stream");
    res.set("Content-Length", String(buffer.length));
    res.set("Cache-Control", "private, max-age=3600");
    res.send(buffer);
  }

  // Make an object public
  async makeObjectPublic(objectPath: string): Promise<string> {
    const { data } = supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(objectPath);

    return data.publicUrl;
  }

  // Normalize object path from full URL to relative path
  normalizeObjectEntityPath(rawPath: string): string {
    if (rawPath.includes("/storage/v1/object/")) {
      const url = new URL(rawPath);
      const parts = url.pathname.split(`/${STORAGE_BUCKET}/`);
      if (parts.length > 1) return parts[1].split("?")[0];
    }
    return rawPath;
  }
}
