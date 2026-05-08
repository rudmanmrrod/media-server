import fs from 'fs';
import path from 'path';
import { getMediaRoots, isVideoFile, type MediaRoot } from './config';

export interface FileItem {
  name: string;
  type: 'file' | 'directory';
  path: string; // ruta relativa dentro del root
  size?: number;
}

export function getRoots(): MediaRoot[] {
  return getMediaRoots();
}

// Lista contenido de un directorio relativo a un root específico
export function listDirectory(root: MediaRoot, relativePath: string = ''): FileItem[] {
  const targetDir = path.join(root.path, relativePath);
  if (!targetDir.startsWith(root.path)) {
    throw new Error('Acceso denegado');
  }
  
  try {
    const entries = fs.readdirSync(targetDir, { withFileTypes: true });
    const items: FileItem[] = [];
    
    for (const entry of entries) {
      const fullPath = path.join(targetDir, entry.name);
      const relative = path.join(relativePath, entry.name);
      
      if (entry.isDirectory()) {
        items.push({
          name: entry.name,
          type: 'directory',
          path: relative
        });
      } else if (entry.isFile() && isVideoFile(entry.name)) {
        const stats = fs.statSync(fullPath);
        items.push({
          name: entry.name,
          type: 'file',
          path: relative,
          size: stats.size
        });
      }
    }
    
    // Ordenar: directorios primero, luego archivos
    items.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
    
    return items;
  } catch (error) {
    console.error(`Error leyendo ${targetDir}:`, error);
    return [];
  }
}

// Obtener ruta absoluta segura para streaming
export function getAbsolutePath(root: MediaRoot, relativePath: string): string {
  const full = path.join(root.path, relativePath);
  if (!full.startsWith(root.path)) {
    throw new Error('Path traversal detectado');
  }
  return full;
}