#!/usr/bin/env node
/**
 * Copia `docs/api/` del backend (canon) a este repo (espejo).
 *
 *   node scripts/sincronizar-docs-api.mjs            Solo compara; no escribe nada.
 *   node scripts/sincronizar-docs-api.mjs --copiar   Copia y verifica.
 *   node scripts/sincronizar-docs-api.mjs --copiar --aceptar=reportes.md,auth.md
 *                                                    Copia también esos archivos aunque
 *                                                    tengan ediciones hechas en este repo.
 *
 * Nunca borra archivos, nunca escribe en el backend y nunca hace commit.
 * Las diferencias de fin de línea (CRLF/LF) no cuentan como cambios.
 *
 * Ruta del backend: `../../Backend/login-autenticacion`, o la variable BACKEND_REPO.
 * Salida: 0 = correcto · 1 = error · 2 = detenido, requiere una decisión humana.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CARPETA = 'docs/api';
const INVENTARIO = 'inventario-endpoints.json';
const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND = resolve(APP, process.env.BACKEND_REPO ?? '../../Backend/login-autenticacion');

class Detenido extends Error {}

const git = (repo, ...args) =>
  execFileSync('git', ['-C', repo, ...args], { maxBuffer: 64 * 1024 * 1024 });
const gitTexto = (repo, ...args) => git(repo, ...args).toString('utf8').trimEnd();

/** Contenido sin diferencias de fin de línea (latin1 conserva cada byte). */
const normalizar = (buffer) => buffer.toString('latin1').replaceAll('\r\n', '\n');
const leer = (repo, archivo) => readFileSync(join(repo, CARPETA, archivo));

/** Archivos versionados de `docs/api/`, relativos a esa carpeta. */
const listar = (repo) =>
  gitTexto(repo, 'ls-files', '-z', '--', CARPETA)
    .split('\0')
    .filter(Boolean)
    .map((ruta) => ruta.slice(CARPETA.length + 1));

function leerArgumentos(args) {
  let copiar = false;
  const aceptados = new Set();
  for (const arg of args) {
    if (arg === '--copiar') copiar = true;
    else if (arg.startsWith('--aceptar=')) {
      for (const nombre of arg.slice('--aceptar='.length).split(',')) {
        if (nombre.trim()) aceptados.add(nombre.trim());
      }
    } else throw new Error(`Argumento desconocido: ${arg}`);
  }
  return { copiar, aceptados };
}

function exigirLimpio(repo, nombre) {
  const estado = gitTexto(repo, 'status', '--porcelain', '--untracked-files=all', '--', CARPETA);
  if (estado) {
    throw new Detenido(`${nombre} tiene cambios sin commit en ${CARPETA}/:\n${estado}`);
  }
}

/** ¿La versión de este repo existió alguna vez en el backend? Si no, se editó aquí. */
function vieneDelBackend(archivo) {
  const ruta = `${CARPETA}/${archivo}`;
  const actual = normalizar(leer(APP, archivo));
  const commits = gitTexto(BACKEND, 'log', '--format=%H', '--diff-filter=AMR', '--', ruta);
  return commits
    .split('\n')
    .filter(Boolean)
    .some((commit) => normalizar(git(BACKEND, 'show', `${commit}:${ruta}`)) === actual);
}

function leerInventario(repo) {
  if (!existsSync(join(repo, CARPETA, INVENTARIO))) return { endpoints: new Map() };
  const datos = JSON.parse(leer(repo, INVENTARIO).toString('utf8'));
  const endpoints = new Map();
  for (const modulo of datos['módulos'] ?? []) {
    for (const endpoint of modulo.endpoints ?? []) {
      endpoints.set(`${endpoint.metodo} ${endpoint.ruta}`, endpoint);
    }
  }
  return { actualizado: datos.actualizado, total: datos.total, endpoints };
}

function imprimirLista(titulo, elementos) {
  console.log(`\n${titulo}: ${elementos.length}`);
  for (const elemento of elementos) console.log(`  - ${elemento}`);
}

function imprimirEndpoints(antes, despues) {
  console.log(
    `\nInventario: ${antes.total ?? '—'} (${antes.actualizado ?? '—'}) → ` +
      `${despues.total ?? '—'} (${despues.actualizado ?? '—'})`
  );
  // Un formato de inventario distinto no debe pasar por «sin cambios».
  if (despues.endpoints.size !== despues.total) {
    console.log(
      `AVISO: el inventario declara ${despues.total} endpoints y se leyeron ${despues.endpoints.size}.`
    );
  }

  const nuevos = [];
  const cambiados = [];
  for (const [clave, endpoint] of despues.endpoints) {
    const previo = antes.endpoints.get(clave);
    if (!previo) {
      nuevos.push(clave);
      continue;
    }
    const campos = [...new Set([...Object.keys(previo), ...Object.keys(endpoint)])].filter(
      (campo) => JSON.stringify(previo[campo]) !== JSON.stringify(endpoint[campo])
    );
    if (campos.length) cambiados.push(`${clave} (${campos.join(', ')})`);
  }
  const eliminados = [...antes.endpoints.keys()].filter((clave) => !despues.endpoints.has(clave));

  const esPanel = (texto) => texto.includes(' /api/v1/admin');
  for (const [ambito, filtro] of [
    ['app', (texto) => !esPanel(texto)],
    ['panel', esPanel],
  ]) {
    imprimirLista(`Endpoints nuevos (${ambito})`, nuevos.filter(filtro));
    imprimirLista(`Endpoints cambiados (${ambito})`, cambiados.filter(filtro));
    imprimirLista(`Endpoints eliminados (${ambito})`, eliminados.filter(filtro));
  }
}

function main() {
  const { copiar, aceptados } = leerArgumentos(process.argv.slice(2));
  if (!existsSync(join(BACKEND, CARPETA))) {
    throw new Error(`No existe ${join(BACKEND, CARPETA)}. Define BACKEND_REPO.`);
  }

  console.log(`Backend: ${gitTexto(BACKEND, 'log', '-1', '--format=%h %cs %s')}`);
  console.log(`Rama del backend: ${gitTexto(BACKEND, 'branch', '--show-current') || '(sin rama)'}`);

  exigirLimpio(BACKEND, 'El backend');
  exigirLimpio(APP, 'Este repo');

  const canon = listar(BACKEND);
  const espejo = new Set(listar(APP));
  const nuevos = canon.filter((archivo) => !espejo.has(archivo));
  const distintos = canon.filter(
    (archivo) =>
      espejo.has(archivo) && normalizar(leer(APP, archivo)) !== normalizar(leer(BACKEND, archivo))
  );
  const soloAqui = [...espejo].filter((archivo) => !canon.includes(archivo));
  const editadosAqui = distintos.filter((archivo) => !vieneDelBackend(archivo));

  imprimirLista('Archivos nuevos', nuevos);
  imprimirLista('Archivos con cambios', distintos);
  imprimirLista('Editados en este repo (revisar antes de copiar)', editadosAqui);
  imprimirLista('Solo en este repo (no se borran)', soloAqui);
  imprimirEndpoints(leerInventario(APP), leerInventario(BACKEND));

  const sobrantes = [...aceptados].filter((archivo) => !editadosAqui.includes(archivo));
  if (sobrantes.length) {
    throw new Error(`--aceptar incluye archivos sin ediciones propias: ${sobrantes.join(', ')}`);
  }

  const pendientes = [...nuevos, ...distintos];
  if (!pendientes.length) {
    console.log('\nRESULTADO: el espejo ya está al día.');
    return;
  }
  const sinAceptar = editadosAqui.filter((archivo) => !aceptados.has(archivo));
  if (sinAceptar.length) {
    throw new Detenido(
      `hay ediciones hechas en este repo que se perderían: ${sinAceptar.join(', ')}`
    );
  }
  if (!copiar) {
    console.log(`\nRESULTADO: ${pendientes.length} archivos por copiar. No se escribió nada.`);
    return;
  }

  for (const archivo of pendientes) {
    // `docs/api/` es plana; una subcarpeta sería un cambio de estructura por revisar.
    if (archivo.includes('/')) throw new Detenido(`subcarpeta no prevista: ${archivo}`);
  }
  for (const archivo of pendientes) {
    writeFileSync(join(APP, CARPETA, archivo), leer(BACKEND, archivo));
  }
  const fallidos = canon.filter(
    (archivo) => normalizar(leer(APP, archivo)) !== normalizar(leer(BACKEND, archivo))
  );
  if (fallidos.length) throw new Error(`No quedaron idénticos: ${fallidos.join(', ')}`);
  console.log(`\nRESULTADO: ${pendientes.length} archivos copiados y verificados. Sin commit.`);
}

try {
  main();
} catch (error) {
  const detenido = error instanceof Detenido;
  console.error(`\n${detenido ? 'DETENIDO' : 'ERROR'}: ${error.message}`);
  process.exitCode = detenido ? 2 : 1;
}
