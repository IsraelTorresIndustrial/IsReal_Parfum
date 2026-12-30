import type {
  Fragrance,
  ProfileMeta,
  PublicGiftProjectionItem,
  Wish,
} from './types';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateOptionalHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function mapPrioridadPublica(
  p: Wish['prioridad']
): PublicGiftProjectionItem['prioridadPublica'] {
  switch (p) {
    case 'alta':
      return 'Alta';
    case 'media':
      return 'Media';
    case 'exploratoria':
      return 'Exploratoria';
  }
}

/**
 * Construye desde cero la proyección pública de regalos (docs/DATOS.md e ir-regalos):
 * - Solo deseos activos con compartirEnRegalos === true y confirmadoParaRegalo === true
 * - Excluye compras por confirmar (compra_intencionada), descartados y duplicados por fragancia
 * - Construye un objeto nuevo copiando ÚNICAMENTE campos autorizados, sin tocar notas ni ensayos privados.
 */
export function buildPublicGiftProjection(
  wishes: Wish[],
  fragrances: Fragrance[]
): PublicGiftProjectionItem[] {
  const fragById = new Map<string, Fragrance>();
  for (const f of fragrances) {
    fragById.set(f.id, f);
  }

  const seenFragranceIds = new Set<string>();
  const priorityWeight: Record<Wish['prioridad'], number> = {
    alta: 0,
    media: 1,
    exploratoria: 2,
  };

  const extractRoadmapRank = (text: string): number => {
    const m = /Roadmap\s*#(\d+)/i.exec(text);
    return m ? Number(m[1]) : 999;
  };

  const eligible = wishes
    .filter((w) => w.estado === 'activo')
    .filter((w) => w.compartirEnRegalos === true && w.confirmadoParaRegalo === true)
    .sort((a, b) => {
      const rankDiff =
        extractRoadmapRank(a.comentarioPublicoInvitado) -
        extractRoadmapRank(b.comentarioPublicoInvitado);
      if (rankDiff !== 0) return rankDiff;
      return priorityWeight[a.prioridad] - priorityWeight[b.prioridad];
    });

  const result: PublicGiftProjectionItem[] = [];

  for (const wish of eligible) {
    if (seenFragranceIds.has(wish.fraganciaId)) continue;
    const frag = fragById.get(wish.fraganciaId);
    if (!frag) continue;
    if (frag.descartado) continue;
    if (frag.compraPorConfirmar) continue;
    if (frag.propiedad === 'confirmada' && wish.intencion !== 'recibir_regalo') {
      continue;
    }

    seenFragranceIds.add(wish.fraganciaId);

    // Objeto construido desde cero: jamás hereda experienciaOriginal, notasOriginales ni observaciones
    const cleanItem: PublicGiftProjectionItem = {
      idPublico: `regalo-${result.length + 1}`,
      nombre: frag.nombre.trim(),
      marca: frag.marca ? frag.marca.trim() : null,
      version: frag.version ? frag.version.trim() : null,
      formatoSolicitado: wish.varianteSolicitada
        ? wish.varianteSolicitada.trim()
        : null,
      prioridadPublica: mapPrioridadPublica(wish.prioridad),
      comentarioParaInvitado: wish.comentarioPublicoInvitado.trim(),
      enlaceHttps: validateOptionalHttpsUrl(wish.enlaceHttpsOpcional),
    };

    result.push(cleanItem);
  }

  return result;
}

/**
 * Genera una página HTML autónoma en estética Botanical Noir,
 * sin scripts, sin llamadas de red externas y sin datos privados en código fuente ni metadatos.
 */
export function renderStandaloneGiftGuideHtml(
  items: PublicGiftProjectionItem[],
  options?: { fechaGeneracionLegible?: string }
): string {
  const fechaTexto = options?.fechaGeneracionLegible ?? 'Edición actualizada';

  const cardsHtml =
    items.length === 0
      ? `<section class="empty" aria-live="polite">
          <p class="empty-title">Aún no hay sugerencias publicadas en esta guía.</p>
          <p class="empty-copy">Consulta directamente antes de elegir un formato o concentración.</p>
        </section>`
      : `<ol class="gift-list">
          ${items
            .map((item, idx) => {
              const headerMeta = [item.marca, item.version]
                .filter((x): x is string => Boolean(x))
                .map(escapeHtml)
                .join(' · ');

              return `<li class="gift-card">
                <div class="gift-top">
                  <span class="gift-index">${String(idx + 1).padStart(2, '0')}</span>
                  <span class="gift-priority priority-${item.prioridadPublica.toLowerCase()}">Prioridad ${escapeHtml(item.prioridadPublica)}</span>
                </div>
                ${headerMeta ? `<p class="gift-brand">${headerMeta}</p>` : ''}
                <h2 class="gift-name">${escapeHtml(item.nombre)}</h2>
                ${
                  item.formatoSolicitado
                    ? `<p class="gift-format"><span>Formato sugerido:</span> ${escapeHtml(item.formatoSolicitado)}</p>`
                    : `<p class="gift-format"><span>Formato sugerido:</span> Libre elección (consultar concentración exacta)</p>`
                }
                ${
                  item.comentarioParaInvitado
                    ? `<p class="gift-note">${escapeHtml(item.comentarioParaInvitado)}</p>`
                    : ''
                }
                ${
                  item.enlaceHttps
                    ? `<p class="gift-link-wrap"><a class="gift-link" href="${escapeHtml(item.enlaceHttps)}" rel="noopener noreferrer" target="_blank">Referencia externa verificada (HTTPS)</a></p>`
                    : ''
                }
              </li>`;
            })
            .join('\n')}
        </ol>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Guía de Regalos · IsReal Parfum</title>
  <style>
    :root {
      color-scheme: dark;
      --obsidian: #0B1016;
      --midnight: #101D2C;
      --botanical: #223C34;
      --gold: #C2A46D;
      --sage: #899C86;
      --ivory: #E8E3D8;
      --secondary: #b1bbb9;
      --rule: rgba(232, 227, 216, 0.17);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--obsidian);
      color: var(--ivory);
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      font-size: 16px;
      line-height: 1.6;
      padding: 32px 20px 72px;
    }
    .page {
      max-width: 820px;
      margin: 0 auto;
    }
    header {
      border-bottom: 1px solid var(--rule);
      padding-bottom: 24px;
      margin-bottom: 32px;
    }
    .monogram {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border: 1px solid rgba(194, 164, 109, 0.45);
      border-radius: 10px;
      color: var(--gold);
      font-family: Georgia, "Times New Roman", serif;
      font-size: 20px;
      letter-spacing: 0.06em;
      margin-bottom: 16px;
    }
    .eyebrow {
      color: var(--gold);
      font-size: 13px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    h1 {
      font-family: Georgia, "Times New Roman", serif;
      font-weight: 500;
      font-size: clamp(2rem, 4.5vw, 3rem);
      line-height: 1.15;
      margin-bottom: 12px;
    }
    .intro {
      color: var(--secondary);
      max-width: 62ch;
    }
    .how-to {
      margin-top: 20px;
      padding: 16px 20px;
      background: var(--midnight);
      border-left: 2px solid var(--gold);
      border-radius: 0 12px 12px 0;
      font-size: 14px;
      color: var(--ivory);
    }
    .gift-list {
      list-style: none;
      display: grid;
      gap: 20px;
    }
    .gift-card {
      background: var(--midnight);
      border: 1px solid var(--rule);
      border-radius: 12px;
      padding: 24px;
    }
    .gift-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }
    .gift-index {
      font-variant-numeric: tabular-nums;
      color: var(--gold);
      font-size: 14px;
      letter-spacing: 0.08em;
    }
    .gift-priority {
      font-size: 12px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--rule);
    }
    .priority-alta {
      background: var(--botanical);
      color: var(--ivory);
      border-color: rgba(137, 156, 134, 0.45);
    }
    .priority-media {
      color: var(--gold);
      border-color: rgba(194, 164, 109, 0.4);
    }
    .priority-exploratoria {
      color: var(--secondary);
    }
    .gift-brand {
      font-size: 14px;
      color: var(--secondary);
      margin-bottom: 4px;
    }
    .gift-name {
      font-family: Georgia, "Times New Roman", serif;
      font-weight: 500;
      font-size: 28px;
      line-height: 1.2;
      margin-bottom: 12px;
    }
    .gift-format {
      font-size: 14px;
      color: var(--ivory);
      margin-bottom: 12px;
    }
    .gift-format span {
      color: var(--secondary);
    }
    .gift-note {
      padding-top: 12px;
      border-top: 1px solid var(--rule);
      color: var(--sage);
      font-size: 15px;
    }
    .gift-link-wrap {
      margin-top: 12px;
    }
    .gift-link {
      color: var(--gold);
      font-size: 14px;
      text-underline-offset: 4px;
    }
    .empty {
      padding: 32px 24px;
      background: var(--midnight);
      border: 1px solid var(--rule);
      border-radius: 12px;
    }
    .empty-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 22px;
      margin-bottom: 6px;
    }
    .empty-copy {
      color: var(--secondary);
      font-size: 14px;
    }
    footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid var(--rule);
      font-size: 13px;
      color: var(--secondary);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 12px;
    }
  </style>
</head>
<body>
  <main class="page">
    <header>
      <div class="monogram" aria-hidden="true">IR</div>
      <p class="eyebrow">IsReal Parfum · Selección para regalar</p>
      <h1>Guía rápida de perfumes deseados</h1>
      <p class="intro">Cada opción de esta lista fue elegida y confirmada personalmente. Las prioridades ayudan a decidir en menos de un minuto entre un acierto seguro o un formato de exploración.</p>
      <p class="how-to">Consejo práctico: respeta la versión o concentración indicada (por ejemplo, Eau de Parfum frente a Eau de Toilette), ya que cambian el aroma. Esta copia es estática y no sincroniza reservas.</p>
    </header>
    ${cardsHtml}
    <footer>
      <span>IsReal Parfum · Guía estática sin rastreo ni notas privadas</span>
      <span>${escapeHtml(fechaTexto)}</span>
    </footer>
  </main>
</body>
</html>`;
}

/**
 * Genera un prompt limpio y compartible para que familiares o amigos puedan pedir ayuda
 * a cualquier IA al elegir un regalo, SIN incluir notas privadas ni datos de terceros.
 */
export function renderShareableGiftPrompt(
  items: PublicGiftProjectionItem[],
  ownedConfirmedFragrances: Fragrance[],
  meta: ProfileMeta
): string {
  const ownerLabel = meta.nombrePropietario ?? 'el destinatario';
  const mercado = meta.mercado ?? 'Chile';
  const moneda = meta.moneda ?? 'CLP';
  const prefs = meta.preferenciasEstructuradas;

  const ownedNames = ownedConfirmedFragrances
    .filter((f) => !f.descartado && f.propiedad === 'confirmada')
    .map((f) => f.nombre.trim());

  const lines: string[] = [
    `Quiero regalarle un perfume a ${ownerLabel}. Actúa como asesor de perfumería experto en ${mercado}. Ayúdame a elegir un regalo que encaje con su estilo y que no duplique su colección. Presupuesto: [${moneda}]. Ocasión: [cumpleaños / aniversario / sorpresa].`,
    '',
  ];

  if (meta.territorios && meta.territorios.length > 0) {
    lines.push(
      `Grandes territorios olfativos: ${meta.territorios.map((t) => `${t.nombre} (${t.descripcion})`).join(' | ')}.`
    );
  }
  if (prefs && prefs.principales.length > 0) {
    lines.push(
      `Perfil olfativo buscado: ${prefs.principales.join(', ')}.`
    );
  }
  if (prefs && prefs.exploracion.length > 0) {
    lines.push(
      `Territorios que le gustaría explorar (preferible en muestras o decants antes de frasco grande): ${prefs.exploracion.join(', ')}.`
    );
  }
  if (prefs && prefs.evitar.length > 0) {
    lines.push(`Evitar estrictamente: ${prefs.evitar.join(', ')}.`);
  }

  lines.push('');
  if (items.length > 0) {
    lines.push('Opciones confirmadas en su guía de regalos:');
    for (const item of items) {
      const detail = [
        item.formatoSolicitado ? `formato ${item.formatoSolicitado}` : null,
        `prioridad ${item.prioridadPublica.toLowerCase()}`,
        item.comentarioParaInvitado || null,
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(`- ${item.nombre}${detail ? ` (${detail})` : ''}`);
    }
  } else {
    lines.push(
      'Aún no hay una lista cerrada de regalos publicada; prioriza sets de muestras/decants alineados al perfil de arriba.'
    );
  }

  if (ownedNames.length > 0) {
    lines.push('');
    lines.push(
      `Ya confirmados en su colección (NO duplicar salvo reposición solicitada): ${ownedNames.join(', ')}.`
    );
  }

  lines.push('');
  lines.push(
    'Entrégame 3 alternativas ajustadas al presupuesto indicando por qué encajan, diferencia frente a su colección, riesgo y una recomendación principal más una opción segura en muestra/decant.'
  );

  return lines.join('\n');
}

