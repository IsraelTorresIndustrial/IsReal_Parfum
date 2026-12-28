'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowsLeftRight,
  DownloadSimple,
  FileArrowUp,
  ShieldCheck,
  Trash,
  UploadSimple,
  Warning,
} from '@phosphor-icons/react';
import { useLab } from '../../context/LabContext';
import type { ImportFieldConflict, ImportReport } from '../../domain/types';

export default function DatosPage() {
  const {
    hydrated,
    mode,
    snapshot,
    summaries,
    switchMode,
    activateDemoMode,
    importProfileJson,
    resolveImportConflict,
    restoreBackupJson,
    wipeCurrentStore,
    simulatedFailure,
    toggleSimulatedFailure,
    clearError,
  } = useLab();

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const [report, setReport] = useState<ImportReport | null>(null);
  const [resolvedConflictIds, setResolvedConflictIds] = useState<Set<string>>(
    new Set()
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [pasteJsonOpen, setPasteJsonOpen] = useState(false);
  const [pastedJson, setPastedJson] = useState('');

  if (!hydrated) {
    return <p className="ir-meta">Cargando administración de datos...</p>;
  }

  const handleProfileImport = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const raw = await file.text();
      const res = await importProfileJson(raw);
      setReport(res);
      setResolvedConflictIds(new Set());
      setStatusMsg(
        `Archivo "${file.name}" procesado en el almacén ${mode === 'personal' ? 'personal' : 'de demostración'}.`
      );
    } catch (err) {
      clearError();
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al validar el archivo JSON.'
      );
    }
  };

  const handleResolveConflict = async (
    conflict: ImportFieldConflict,
    choice: 'keep_manual' | 'accept_incoming'
  ) => {
    const key = `${conflict.fraganciaId}:${conflict.campo}`;
    await resolveImportConflict(conflict, choice);
    setResolvedConflictIds((prev) => new Set([...prev, key]));
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(
      {
        ...snapshot,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `respaldo-isreal-parfum-${mode}-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg('Respaldo JSON versionado descargado correctamente.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const text = await file.text();
      await restoreBackupJson(text);
      setReport(null);
      setStatusMsg(
        `Respaldo "${file.name}" restaurado íntegramente con sus IDs y relaciones.`
      );
    } catch (err) {
      clearError();
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo restaurar el respaldo seleccionado.'
      );
    }
  };

  const handleWipeConfirmed = async () => {
    await wipeCurrentStore();
    setConfirmDeleteStep(false);
    setReport(null);
    setStatusMsg(
      `Datos locales del almacén ${mode === 'personal' ? 'personal' : 'demo'} eliminados.`
    );
  };

  return (
    <div className="ir-stack-8">
      <header className="ir-stack-2">
        <span className="ir-eyebrow">Privacidad y almacenamiento local</span>
        <h1 className="ir-display-lg">Datos, importación y respaldo</h1>
        <p className="ir-meta" style={{ maxWidth: '68ch' }}>
          Todo tu laboratorio vive en IndexedDB dentro de este navegador y origen.
          Ningún registro privado se envía a servidores externos ni se integra en
          la compilación.
        </p>
      </header>

      {statusMsg && (
        <div className="ir-alert ir-alert-success" role="status">
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div className="ir-alert ir-alert-error" role="alert">
          {errorMsg}
        </div>
      )}

      {/* Importación de perfil_olfativo.json */}
      <section className="ir-card ir-stack-4" aria-labelledby="import-heading">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">Paso principal</span>
            <h2 id="import-heading" className="ir-display-md">
              Importar perfil olfativo (.json)
            </h2>
          </div>
          <span className="ir-badge ir-badge-gold">
            Almacén activo: {mode === 'personal' ? 'Personal' : 'Demo separada'}
          </span>
        </div>

        <p className="ir-meta">
          Selecciona <code>private/contexto/perfil_olfativo.json</code> desde tu
          equipo. Se validan todos los campos antes de escribir, se conservan tus
          fechas y textos literales y reimportar el mismo archivo no crea
          duplicados ni borra tus ediciones.
        </p>

        <div className="ir-row">
          <button
            type="button"
            className="ir-btn ir-btn-primary"
            onClick={() => importInputRef.current?.click()}
          >
            <FileArrowUp size={20} weight="duotone" aria-hidden="true" />
            Seleccionar JSON de perfil
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => void handleProfileImport(e)}
          />
          {summaries.length > 0 && (
            <Link href="/coleccion" className="ir-btn ir-btn-secondary">
              Ir a Colección ({summaries.length})
            </Link>
          )}
          <button
            type="button"
            className="ir-btn ir-btn-botanical"
            onClick={() => setPasteJsonOpen(!pasteJsonOpen)}
          >
            {pasteJsonOpen
              ? 'Ocultar pegado directo'
              : 'Pegar consolidado JSON del chat'}
          </button>
        </div>

        {pasteJsonOpen && (
          <div className="ir-stack-3">
            <label htmlFor="paste-json-area" className="ir-label">
              Pega aquí el bloque JSON consolidado desde nuestra conversación
            </label>
            <textarea
              id="paste-json-area"
              className="ir-textarea"
              placeholder='{"version":"...","fragancias":[...]}'
              value={pastedJson}
              onChange={(e) => setPastedJson(e.target.value)}
            />
            <div className="ir-row">
              <button
                type="button"
                className="ir-btn ir-btn-primary"
                onClick={() => {
                  setErrorMsg(null);
                  setStatusMsg(null);
                  void importProfileJson(pastedJson)
                    .then((res) => {
                      setReport(res);
                      setResolvedConflictIds(new Set());
                      setPastedJson('');
                      setPasteJsonOpen(false);
                      setStatusMsg(
                        'Consolidado pegado procesado sin duplicados en el almacén activo.'
                      );
                    })
                    .catch((err) => {
                      clearError();
                      setErrorMsg(
                        err instanceof Error
                          ? err.message
                          : 'JSON inválido en el texto pegado.'
                      );
                    });
                }}
              >
                Aplicar consolidado pegado
              </button>
            </div>
          </div>
        )}

        {report && (
          <div
            className="ir-card ir-stack-4"
            style={{ background: 'var(--surface)' }}
            aria-live="polite"
          >
            <h3 className="ir-display-md">Resultado de la importación</h3>
            <div
              className="tabular"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '12px',
              }}
            >
              <div>
                <p className="ir-meta">Altas nuevas</p>
                <p className="ir-display-md">{report.added}</p>
              </div>
              <div>
                <p className="ir-meta">Coincidencias exactas</p>
                <p className="ir-display-md">{report.matched}</p>
              </div>
              <div>
                <p className="ir-meta">Conflictos manuales</p>
                <p className="ir-display-md">{report.conflicts.length}</p>
              </div>
              <div>
                <p className="ir-meta">Descartados respetados</p>
                <p className="ir-display-md">{report.skippedDiscarded}</p>
              </div>
            </div>

            {report.unknownStates.length > 0 && (
              <div className="ir-stack-2">
                <p className="ir-label">
                  Estados no catalogados marcados para revisión (
                  {report.unknownStates.length}):
                </p>
                <ul className="ir-meta">
                  {report.unknownStates.map((u) => (
                    <li key={u.id}>
                      {u.nombre} ({u.id}) → estado <code>{u.rawState}</code>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.conflicts.length > 0 && (
              <div className="ir-stack-3">
                <p className="ir-label">
                  Conflictos detectados con ediciones manuales previas:
                </p>
                {report.conflicts.map((c) => {
                  const key = `${c.fraganciaId}:${c.campo}`;
                  const done = resolvedConflictIds.has(key);
                  return (
                    <div
                      key={key}
                      className="ir-card ir-stack-2"
                      style={{ padding: '16px' }}
                    >
                      <p style={{ fontWeight: 600 }}>
                        {c.nombreActual} · campo <code>{c.campo}</code>
                      </p>
                      <p className="ir-meta">
                        Tu valor actual: “{c.valorManualActual ?? 'vacío'}” |
                        Valor en archivo: “{c.valorArchivoEntrante ?? 'vacío'}”
                      </p>
                      {done ? (
                        <span className="ir-meta" style={{ color: 'var(--isreal-sage)' }}>
                          Decisión aplicada.
                        </span>
                      ) : (
                        <div className="ir-row">
                          <button
                            type="button"
                            className="ir-btn ir-btn-secondary"
                            onClick={() =>
                              void handleResolveConflict(c, 'keep_manual')
                            }
                          >
                            Conservar mi edición
                          </button>
                          <button
                            type="button"
                            className="ir-btn ir-btn-botanical"
                            onClick={() =>
                              void handleResolveConflict(c, 'accept_incoming')
                            }
                          >
                            Usar valor del archivo
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Separación estricta Personal vs Demo */}
      <section className="ir-card ir-stack-4" aria-labelledby="mode-heading">
        <div className="ir-row-between">
          <div>
            <span className="ir-eyebrow">Aislamiento de almacenes</span>
            <h2 id="mode-heading" className="ir-display-md">
              Espacio Personal frente a Modo Demo
            </h2>
          </div>
          <ArrowsLeftRight size={22} weight="duotone" color="var(--accent)" />
        </div>
        <p className="ir-meta">
          Puedes alternar en cualquier momento entre tu almacén privado y el
          almacén de demostración con datos sintéticos sin mezclar registros.
        </p>
        <div className="ir-row">
          <button
            type="button"
            className={`ir-btn ${mode === 'personal' ? 'ir-btn-primary' : 'ir-btn-secondary'}`}
            onClick={() => void switchMode('personal')}
          >
            Usar almacén Personal
          </button>
          <button
            type="button"
            className="ir-btn ir-btn-secondary"
            onClick={() => void activateDemoMode('minimal')}
          >
            Cargar Demo base (fixtures/demo.json)
          </button>
          <button
            type="button"
            className="ir-btn ir-btn-botanical"
            onClick={() => void activateDemoMode('exploracion')}
          >
            Cargar Demo completa (ensayo abierto + nombres largos)
          </button>
        </div>
      </section>

      {/* Respaldo privado completo y eliminación con confirmación */}
      <section className="ir-grid-12">
        <div className="col-7 ir-card ir-stack-4">
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">Portabilidad</span>
              <h2 className="ir-display-md">Respaldo y restauración completa</h2>
            </div>
            <ShieldCheck size={22} weight="duotone" color="var(--isreal-sage)" />
          </div>
          <p className="ir-meta">
            Exporta un archivo JSON con versión de esquema (v1) que incluye
            fragancias, frascos, ensayos, observaciones, deseos y evidencias para
            conservar copia fuera del navegador o restaurarlo en otro equipo.
          </p>
          <div className="ir-row">
            <button
              type="button"
              className="ir-btn ir-btn-primary"
              onClick={handleExportBackup}
            >
              <DownloadSimple size={20} weight="duotone" aria-hidden="true" />
              Exportar respaldo privado
            </button>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              onClick={() => restoreInputRef.current?.click()}
            >
              <UploadSimple size={20} weight="duotone" aria-hidden="true" />
              Restaurar respaldo
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => void handleRestoreFile(e)}
            />
          </div>
        </div>

        <div className="col-5 ir-card ir-stack-4">
          <div className="ir-row-between">
            <div>
              <span className="ir-eyebrow">Zona delicada</span>
              <h2 className="ir-display-md">Eliminar datos locales</h2>
            </div>
            <Warning size={22} weight="duotone" color="var(--danger)" />
          </div>
          <p className="ir-meta">
            Borra únicamente el almacén activo ({mode === 'personal' ? 'Personal' : 'Demo'}).
            Exporta un respaldo antes si deseas conservar tu historial.
          </p>

          {!confirmDeleteStep ? (
            <button
              type="button"
              className="ir-btn ir-btn-danger"
              onClick={() => setConfirmDeleteStep(true)}
            >
              <Trash size={18} weight="duotone" aria-hidden="true" />
              Eliminar datos de este almacén
            </button>
          ) : (
            <div className="ir-stack-3">
              <p style={{ color: 'var(--danger)', fontSize: '14px', fontWeight: 600 }}>
                ¿Confirmas vaciar el almacén {mode}? Esta acción no se puede deshacer sin respaldo.
              </p>
              <div className="ir-row">
                <button
                  type="button"
                  className="ir-btn ir-btn-danger"
                  onClick={() => void handleWipeConfirmed()}
                >
                  Sí, eliminar ahora
                </button>
                <button
                  type="button"
                  className="ir-btn ir-btn-secondary"
                  onClick={() => setConfirmDeleteStep(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <hr className="ir-divider" style={{ marginBlock: '8px' }} />

          <div className="ir-row-between">
            <span className="ir-meta">Diagnóstico QA · fallo de escritura:</span>
            <button
              type="button"
              className="ir-chip"
              aria-pressed={simulatedFailure}
              onClick={() => toggleSimulatedFailure(!simulatedFailure)}
            >
              {simulatedFailure
                ? 'Rechazo simulado ACTIVO'
                : 'Simular rechazo local'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
