import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Carga en tiempo de ejecución el perfil local del propietario SOLO si existe en disco.
 * No se empaqueta jamás en el build (.next/) ni se incluye en Git (/private/ está ignorado).
 * En clones limpios o despliegues sin carpeta privada responde { available: false }.
 */
export async function GET() {
  const candidates = [
    path.join(
      process.cwd(),
      'private',
      'contexto',
      'perfil_olfativo_enriquecido.json'
    ),
    path.join(process.cwd(), 'private', 'contexto', 'perfil_olfativo.json'),
  ];

  const foundPath = candidates.find((p) => existsSync(p));
  if (!foundPath) {
    return NextResponse.json(
      { available: false, rawJson: null, sourceLabel: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const rawJson = readFileSync(foundPath, 'utf8');
    const sourceLabel = path.basename(foundPath);
    return NextResponse.json(
      { available: true, rawJson, sourceLabel },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { available: false, rawJson: null, sourceLabel: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
