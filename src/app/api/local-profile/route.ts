import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function buildPayload(rawJson: string, sourceLabel: string) {
  const fingerprint = createHash('sha256')
    .update(rawJson)
    .digest('hex')
    .slice(0, 16);
  return NextResponse.json(
    { available: true, rawJson, sourceLabel, fingerprint },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

/**
 * Carga en tiempo de ejecución el perfil del propietario sin empaquetar jamás /private/ en Git ni .next/.
 * Orden de prioridad seguro:
 * 1. Archivo local en private/contexto/ (desarrollo y servidor local).
 * 2. Variable de entorno privada solo de servidor (ISREAL_PROFILE_JSON_B64 o ISREAL_PROFILE_JSON) para Vercel.
 * En clones limpios sin archivo local ni variable configurada responde { available: false }.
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
  if (foundPath) {
    try {
      const rawJson = readFileSync(foundPath, 'utf8');
      return buildPayload(rawJson, path.basename(foundPath));
    } catch {
      return NextResponse.json(
        { available: false, rawJson: null, sourceLabel: null, fingerprint: null },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }
  }

  // Fallback opcional solo en servidor (ej. variable de entorno privada en Vercel)
  const envB64 = process.env['ISREAL_PROFILE_JSON_B64']?.trim();
  if (envB64) {
    try {
      const decoded = Buffer.from(envB64, 'base64').toString('utf8');
      return buildPayload(decoded, 'env:ISREAL_PROFILE_JSON_B64');
    } catch {
      // Si el base64 es inválido, no romper la app
    }
  }

  const envRaw = process.env['ISREAL_PROFILE_JSON']?.trim();
  if (envRaw) {
    return buildPayload(envRaw, 'env:ISREAL_PROFILE_JSON');
  }

  return NextResponse.json(
    { available: false, rawJson: null, sourceLabel: null, fingerprint: null },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
