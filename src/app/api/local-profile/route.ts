import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { NextResponse, type NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
/** Región más cercana a Chile para reducir latencia en Vercel Functions */
export const preferredRegion = ['gru1'];

interface CachedProfileEntry {
  cacheKey: string;
  rawJson: string;
  sourceLabel: string;
  fingerprint: string;
}

let memoryCache: CachedProfileEntry | null = null;

function minifyJsonSafe(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw));
  } catch {
    return raw;
  }
}

function buildEntry(
  cacheKey: string,
  rawJson: string,
  sourceLabel: string
): CachedProfileEntry {
  const minified = minifyJsonSafe(rawJson);
  const fingerprint = createHash('sha256')
    .update(minified)
    .digest('hex')
    .slice(0, 16);
  const entry: CachedProfileEntry = {
    cacheKey,
    rawJson: minified,
    sourceLabel,
    fingerprint,
  };
  memoryCache = entry;
  return entry;
}

function resolveProfileEntry(): CachedProfileEntry | null {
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
      const st = statSync(foundPath);
      const cacheKey = `fs:${foundPath}:${st.mtimeMs}:${st.size}`;
      if (memoryCache && memoryCache.cacheKey === cacheKey) {
        return memoryCache;
      }
      const rawJson = readFileSync(foundPath, 'utf8');
      return buildEntry(cacheKey, rawJson, path.basename(foundPath));
    } catch {
      return null;
    }
  }

  // Fallback opcional solo en servidor (variable de entorno privada en Vercel)
  // Preferir ISREAL_PROFILE_JSON_GZ_B64 (gzip + base64, ~36 KB) para respetar el límite de 64 KB de Vercel.
  const envGzB64 = process.env['ISREAL_PROFILE_JSON_GZ_B64']?.trim();
  if (envGzB64) {
    const cacheKey = `env_gz:${envGzB64.length}:${envGzB64.slice(0, 16)}:${envGzB64.slice(-16)}`;
    if (memoryCache && memoryCache.cacheKey === cacheKey) {
      return memoryCache;
    }
    try {
      const decoded = gunzipSync(Buffer.from(envGzB64, 'base64')).toString(
        'utf8'
      );
      return buildEntry(cacheKey, decoded, 'env:ISREAL_PROFILE_JSON_GZ_B64');
    } catch {
      // Si el gzip/base64 es inválido, no romper la app
    }
  }

  const envB64 = process.env['ISREAL_PROFILE_JSON_B64']?.trim();
  if (envB64) {
    const cacheKey = `env_b64:${envB64.length}:${envB64.slice(0, 16)}`;
    if (memoryCache && memoryCache.cacheKey === cacheKey) {
      return memoryCache;
    }
    try {
      const decoded = Buffer.from(envB64, 'base64').toString('utf8');
      return buildEntry(cacheKey, decoded, 'env:ISREAL_PROFILE_JSON_B64');
    } catch {
      // Si el base64 es inválido, no romper la app
    }
  }

  const envRaw = process.env['ISREAL_PROFILE_JSON']?.trim();
  if (envRaw) {
    const cacheKey = `env_raw:${envRaw.length}:${envRaw.slice(0, 16)}`;
    if (memoryCache && memoryCache.cacheKey === cacheKey) {
      return memoryCache;
    }
    return buildEntry(cacheKey, envRaw, 'env:ISREAL_PROFILE_JSON');
  }

  return null;
}

/**
 * Carga en tiempo de ejecución el perfil del propietario sin empaquetar jamás /private/ en Git ni .next/.
 * - Cachea en memoria del servidor el JSON minificado y su huella SHA-256.
 * - Si el cliente ya envía ?fp=<huella> coincidente, responde ~70 bytes (unchanged: true) sin retransferir el JSON.
 */
export async function GET(request: NextRequest) {
  const entry = resolveProfileEntry();
  if (!entry) {
    return NextResponse.json(
      {
        available: false,
        unchanged: false,
        rawJson: null,
        sourceLabel: null,
        fingerprint: null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const clientFp =
    request.nextUrl.searchParams.get('fp')?.trim() ||
    request.headers.get('if-none-match')?.replace(/^W\/|"$/g, '').trim() ||
    '';

  if (clientFp && clientFp === entry.fingerprint) {
    return NextResponse.json(
      {
        available: true,
        unchanged: true,
        rawJson: null,
        sourceLabel: entry.sourceLabel,
        fingerprint: entry.fingerprint,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
          ETag: `"${entry.fingerprint}"`,
        },
      }
    );
  }

  return NextResponse.json(
    {
      available: true,
      unchanged: false,
      rawJson: entry.rawJson,
      sourceLabel: entry.sourceLabel,
      fingerprint: entry.fingerprint,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
        ETag: `"${entry.fingerprint}"`,
      },
    }
  );
}
