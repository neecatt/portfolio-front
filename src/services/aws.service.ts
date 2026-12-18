import { apiService } from "./api.service";

export interface IS3Service {
  uploadToS3(file: File, key?: string): Promise<string>;
  getSignedUrl(key: string): Promise<string>;
}

export class S3Service implements IS3Service {
  /** Uploads `file` and returns its storage key (`key`, or the file name). */
  async uploadToS3(file: File, key: string = file.name): Promise<string> {
    try {
      const response = await apiService.get<{ url: string }>(
        `s3/presigned-url?filename=${encodeURIComponent(key)}&type=${encodeURIComponent(file.type)}`
      );
      const { url } = response;

      const upload = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!upload.ok) {
        throw new Error(`Upload failed with status ${upload.status}`);
      }

      return key;
    } catch (error) {
      console.error("Error uploading file to R2:", error);
      throw new Error("Failed to upload file to R2");
    }
  }

  async getSignedUrl(key: string): Promise<string> {
    try {
      const response = await apiService.get<{ url: string }>(
        `s3/download-url?filename=${encodeURIComponent(key)}`
      );
      return response.url;
    } catch (error) {
      console.error("Error generating signed URL:", error);
      throw new Error("Failed to generate download URL");
    }
  }
}

export const s3Service = new S3Service();
