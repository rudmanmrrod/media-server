import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { getRoots, getAbsolutePath } from '@/lib/filesystem';
import mime from 'mime-types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const rootId = parseInt(searchParams.get('rootId') || '', 10);
  const filePath = searchParams.get('path') || '';
  
  const roots = getRoots();
  const root = roots.find(r => r.id === rootId);
  
  if (!root || !filePath) {
    return new NextResponse('Parámetros inválidos', { status: 400 });
  }
  
  try {
    const absolutePath = getAbsolutePath(root, filePath);
    const stat = fs.statSync(absolutePath);
    const fileSize = stat.size;
    const mimeType = mime.lookup(absolutePath) || 'video/mp4';
    
    const rangeHeader = request.headers.get('range');
    
    if (!rangeHeader) {
      // Sin range, envía todo el archivo (pero mejor indicar soporte)
      const stream = fs.createReadStream(absolutePath);
      return new NextResponse(stream as any, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': fileSize.toString(),
          'Accept-Ranges': 'bytes',
        },
      });
    }
    
    // Procesar rango
    const range = rangeHeader.replace(/bytes=/, '').split('-');
    const start = parseInt(range[0], 10);
    const end = range[1] ? parseInt(range[1], 10) : fileSize - 1;
    const chunkSize = (end - start) + 1;
    
    const stream = fs.createReadStream(absolutePath, { start, end });
    
    return new NextResponse(stream as any, {
      status: 206,
      headers: {
        'Content-Type': mimeType,
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize.toString(),
      },
    });
  } catch (error: any) {
    console.error(error);
    return new NextResponse('Archivo no encontrado', { status: 404 });
  }
}