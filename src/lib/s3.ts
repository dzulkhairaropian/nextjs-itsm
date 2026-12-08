import "server-only";

import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerEnv } from "@/lib/env";

let cachedClient: S3Client | null = null;
const ensuredBuckets = new Set<string>();

export function isS3Configured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.S3_ENDPOINT?.trim() &&
      env.S3_ACCESS_KEY?.trim() &&
      env.S3_SECRET_KEY?.trim(),
  );
}

export function getS3Client(): S3Client {
  if (cachedClient) return cachedClient;
  const env = getServerEnv();
  const endpoint = env.S3_ENDPOINT?.trim();
  const accessKeyId = env.S3_ACCESS_KEY?.trim();
  const secretAccessKey = env.S3_SECRET_KEY?.trim();

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "S3 / MinIO is not configured. Set S3_ENDPOINT, S3_ACCESS_KEY, and S3_SECRET_KEY.",
    );
  }

  cachedClient = new S3Client({
    region: env.S3_REGION || "ap-southeast-3",
    endpoint,
    forcePathStyle: env.S3_FORCE_PATH_STYLE !== "false",
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return cachedClient;
}

export async function ensureBucketExists(bucketName?: string): Promise<string> {
  const env = getServerEnv();
  const bucket = (bucketName ?? env.S3_BUCKET).trim();
  if (ensuredBuckets.has(bucket)) return bucket;

  const client = getS3Client();
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    ensuredBuckets.add(bucket);
    return bucket;
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
    ensuredBuckets.add(bucket);
    return bucket;
  }
}

export async function uploadBufferToS3(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  bucket?: string;
  metadata?: Record<string, string>;
}): Promise<{ bucket: string; key: string }> {
  const bucket = await ensureBucketExists(params.bucket);
  const client = getS3Client();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
      Metadata: params.metadata,
    }),
  );

  return { bucket, key: params.key };
}

export async function getPresignedDownloadUrl(params: {
  key: string;
  bucket?: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const env = getServerEnv();
  const bucket = (params.bucket ?? env.S3_BUCKET).trim();
  const client = getS3Client();

  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: params.key,
    }),
    { expiresIn: params.expiresInSeconds ?? 300 },
  );
}
