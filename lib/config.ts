import fs from 'fs';
import path from 'path';

export interface MediaRoot {
  id: number;
  path: string;
  name: string;
}

function isValidDirectory(dirPath: string): boolean {
  try {
    return fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

export function getMediaRoots(): MediaRoot[] {
  const dirsEnv = process.env.VIDEO_DIRS || '';
  const dirs = dirsEnv.split(',').map(d => d.trim()).filter(d => d);
  
  return dirs
    .filter(isValidDirectory)
    .map((dirPath, index) => ({
      id: index,
      path: path.resolve(dirPath),
      name: path.basename(dirPath)
    }));
}

export function getAllowedExtensions(): string[] {
  const extEnv = process.env.ALLOWED_EXTENSIONS || '.mp4,.mkv,.avi,.mov,.webm,.m4v';
  return extEnv.split(',').map(e => e.trim().toLowerCase());
}

export function isVideoFile(fileName: string): boolean {
  const ext = path.extname(fileName).toLowerCase();
  return getAllowedExtensions().includes(ext);
}