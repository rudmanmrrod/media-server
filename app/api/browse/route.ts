import { NextRequest, NextResponse } from 'next/server';
import { getRoots, listDirectory } from '@/lib/filesystem';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const rootId = parseInt(searchParams.get('rootId') || '', 10);
  const relativePath = searchParams.get('path') || '';
  
  const roots = getRoots();
  const root = roots.find(r => r.id === rootId);
  
  if (!root) {
    return NextResponse.json({ error: 'Root no encontrado' }, { status: 404 });
  }
  
  try {
    const items = listDirectory(root, relativePath);
    return NextResponse.json({ items, root, currentPath: relativePath });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}