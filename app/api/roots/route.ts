import { NextResponse } from 'next/server';
import { getMediaRoots } from '@/lib/config';

export async function GET() {
  const roots = getMediaRoots().map(({ id, name, path }) => ({ id, name, path }));
  return NextResponse.json(roots);
}