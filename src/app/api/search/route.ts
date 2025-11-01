import { NextRequest, NextResponse } from 'next/server';
import { searchAndScan, type SearchInput } from '@/lib/searchAgent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<SearchInput>;
    const partName = (body.partName || '').toString().trim();
    const partNumber = (body.partNumber || '').toString().trim();
    const sites = (body.sites || []).filter(Boolean).map(s => ({ site: (typeof s === 'string' ? s : s.site).toString().trim() })).slice(0, 8);
    const maxPagesPerSite = Math.min(Math.max(Number(body.maxPagesPerSite) || 8, 1), 15);

    if ((!partName && !partNumber) || sites.length === 0) {
      return NextResponse.json({ error: 'partName or partNumber required, and at least one site' }, { status: 400 });
    }

    const data = await searchAndScan({ partName, partNumber, sites, maxPagesPerSite });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
