/**
 * Safe, repeatable setup script for seeding the 11 approved GypCraft catalog products.
 *
 * SAFETY DESIGN:
 * - Defaults to DRY RUN (no network requests, no database writes).
 * - Validates all 11 products against firebase-blueprint.json constraints and checks
 *   that every referenced image file exists in public/.
 * - To actually write to Firestore, you MUST pass ALL of:
 *     --apply
 *     --confirm-project=<projectId>
 *     --confirm-database=<firestoreDatabaseId>
 *   AND provide a short-lived authorized bearer token via environment variable:
 *     FIRESTORE_ACCESS_TOKEN=<gcp-oauth-access-token>
 *     (or ADMIN_ID_TOKEN=<firebase-id-token-for-a-user-in-/admins/{uid}>)
 * - Uses idempotent Firestore documents:commit with server timestamp transforms
 *   for updatedAt so re-running safely updates the same 11 /catalog/{productId} docs.
 *
 * Usage:
 *   # 1. Preview & validate (safe, zero writes)
 *   npx tsx scripts/seed-catalog.ts
 *
 *   # 2. Apply after verifying project, database, and data
 *   FIRESTORE_ACCESS_TOKEN="<token>" npx tsx scripts/seed-catalog.ts \
 *     --apply \
 *     --confirm-project=upheld-glyph-lpz3c \
 *     --confirm-database=ai-studio-gypcraftstoreown-bd425aeb-22d5-4437-8091-a384a542951b
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GYPCRAFT_CATALOG } from '../src/constants/catalog';
import type { CatalogProduct } from '../src/types/models';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const CONFIG_PATH = path.join(ROOT_DIR, 'firebase-applet-config.json');

const EXPECTED_COUNT = 11;
const ID_PATTERN = /^[a-zA-Z0-9_-]{2,64}$/;
const ALLOWED_CATEGORIES = new Set<CatalogProduct['category']>([
  'Flower Vase',
  'Candle Jar',
  'Jewelry Box',
  'Gypsum Tray',
  'Gypsum Bowl',
]);

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

interface ParsedArgs {
  apply: boolean;
  confirmProject: string;
  confirmDatabase: string;
}

function parseArgs(argv: string[]): ParsedArgs {
  let apply = false;
  let confirmProject = '';
  let confirmDatabase = '';

  for (const arg of argv) {
    if (arg === '--apply') {
      apply = true;
    } else if (arg.startsWith('--confirm-project=')) {
      confirmProject = arg.slice('--confirm-project='.length).trim();
    } else if (arg.startsWith('--confirm-database=')) {
      confirmDatabase = arg.slice('--confirm-database='.length).trim();
    } else if (arg === '--dry-run') {
      apply = false;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { apply, confirmProject, confirmDatabase };
}

function loadConfig(): FirebaseAppletConfig {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Missing firebase-applet-config.json at ${CONFIG_PATH}`);
  }
  const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as Partial<FirebaseAppletConfig>;
  const projectId = (process.env.FIREBASE_PROJECT_ID || raw.projectId || '').trim();
  const firestoreDatabaseId = (
    process.env.FIREBASE_DATABASE_ID ||
    raw.firestoreDatabaseId ||
    ''
  ).trim();

  if (!projectId || !firestoreDatabaseId) {
    throw new Error('Could not resolve projectId and firestoreDatabaseId.');
  }

  return { projectId, firestoreDatabaseId };
}

function assertCatalogValid(products: readonly CatalogProduct[]): void {
  if (products.length !== EXPECTED_COUNT) {
    throw new Error(`Expected exactly ${EXPECTED_COUNT} products, found ${products.length}.`);
  }

  const seenIds = new Set<string>();
  const seenSortOrders = new Set<number>();

  for (const product of products) {
    if (!ID_PATTERN.test(product.id)) {
      throw new Error(`Invalid product ID format: "${product.id}"`);
    }
    if (seenIds.has(product.id)) {
      throw new Error(`Duplicate product ID detected: "${product.id}"`);
    }
    seenIds.add(product.id);

    if (typeof product.name !== 'string' || product.name.trim().length < 2 || product.name.length > 100) {
      throw new Error(`Invalid product name for "${product.id}"`);
    }
    if (!ALLOWED_CATEGORIES.has(product.category)) {
      throw new Error(`Invalid category "${product.category}" for "${product.id}"`);
    }
    if (!Number.isInteger(product.wholesalePrice) || product.wholesalePrice <= 0) {
      throw new Error(`wholesalePrice must be a positive integer for "${product.id}"`);
    }
    if (!Number.isInteger(product.availableSupply) || product.availableSupply < 0) {
      throw new Error(`availableSupply must be a non-negative integer for "${product.id}"`);
    }
    if (!Number.isInteger(product.sortOrder) || product.sortOrder < 1 || seenSortOrders.has(product.sortOrder)) {
      throw new Error(`Invalid or duplicate sortOrder for "${product.id}"`);
    }
    seenSortOrders.add(product.sortOrder);

    if (product.active !== true) {
      throw new Error(`Product "${product.id}" must have active === true for approved catalog seeding.`);
    }

    if (typeof product.imagePath !== 'string' || !product.imagePath.startsWith('/assets/')) {
      throw new Error(`Invalid imagePath "${product.imagePath}" for "${product.id}"`);
    }

    // Confine image path strictly inside public/ directory
    const relativeAsset = product.imagePath.replace(/^\/+/, '');
    const resolvedAsset = path.resolve(PUBLIC_DIR, relativeAsset);
    if (!resolvedAsset.startsWith(PUBLIC_DIR + path.sep)) {
      throw new Error(`Image path escapes public/ directory: "${product.imagePath}"`);
    }
    if (!fs.existsSync(resolvedAsset)) {
      throw new Error(`Missing image asset file for "${product.id}": ${relativeAsset}`);
    }
  }
}

function buildFirestoreDocumentWrites(
  projectId: string,
  databaseId: string,
  products: readonly CatalogProduct[]
) {
  const baseName = `projects/${projectId}/databases/${databaseId}/documents`;
  return products.map((product) => ({
    update: {
      name: `${baseName}/catalog/${product.id}`,
      fields: {
        id: { stringValue: product.id },
        name: { stringValue: product.name },
        category: { stringValue: product.category },
        wholesalePrice: { integerValue: String(product.wholesalePrice) },
        availableSupply: { integerValue: String(product.availableSupply) },
        imagePath: { stringValue: product.imagePath },
        sortOrder: { integerValue: String(product.sortOrder) },
        active: { booleanValue: true },
      },
    },
    updateTransforms: [
      {
        fieldPath: 'updatedAt',
        setToServerValue: 'REQUEST_TIME',
      },
    ],
  }));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig();
  assertCatalogValid(GYPCRAFT_CATALOG);

  console.log('=== GypCraft Catalog Seed Script ===');
  console.log(`Target Project ID : ${config.projectId}`);
  console.log(`Target Database ID: ${config.firestoreDatabaseId}`);
  console.log(`Validated Products: ${GYPCRAFT_CATALOG.length} (all images verified in public/)`);
  console.log(`Mode              : ${args.apply ? 'APPLY (WRITES TO FIRESTORE)' : 'DRY RUN (NO WRITES)'}`);
  console.log('');

  for (const p of GYPCRAFT_CATALOG) {
    console.log(
      `  ${String(p.sortOrder).padStart(2, ' ')}. ${p.id.padEnd(24, ' ')} | ${String(p.wholesalePrice).padStart(3, ' ')} BDT | active=${p.active} | ${p.name} | ${p.imagePath}`
    );
  }
  console.log('');

  if (!args.apply) {
    console.log('DRY RUN complete. Zero network requests made and zero documents written.');
    console.log('To apply after verifying project, database, and data, pass:');
    console.log(
      `  FIRESTORE_ACCESS_TOKEN="<token>" npx tsx scripts/seed-catalog.ts --apply --confirm-project=${config.projectId} --confirm-database=${config.firestoreDatabaseId}`
    );
    return;
  }

  // Safety gates for --apply mode
  if (args.confirmProject !== config.projectId) {
    throw new Error(
      `Refusing to write: --confirm-project ("${args.confirmProject}") does not match target projectId ("${config.projectId}").`
    );
  }
  if (args.confirmDatabase !== config.firestoreDatabaseId) {
    throw new Error(
      `Refusing to write: --confirm-database ("${args.confirmDatabase}") does not match target databaseId ("${config.firestoreDatabaseId}").`
    );
  }

  const bearerToken = (process.env.FIRESTORE_ACCESS_TOKEN || process.env.ADMIN_ID_TOKEN || '').trim();
  if (!bearerToken) {
    throw new Error(
      'Refusing to write: set FIRESTORE_ACCESS_TOKEN (GCP OAuth token) or ADMIN_ID_TOKEN (Firebase ID token for an /admins/{uid} user) in the environment.'
    );
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    config.projectId
  )}/databases/${encodeURIComponent(config.firestoreDatabaseId)}/documents:commit`;

  const writes = buildFirestoreDocumentWrites(
    config.projectId,
    config.firestoreDatabaseId,
    GYPCRAFT_CATALOG
  );

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${bearerToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Firestore commit failed with HTTP ${response.status}: ${errorText}`);
  }

  const result = (await response.json()) as { writeResults?: unknown[] };
  console.log(
    `SUCCESS: Committed ${result.writeResults?.length ?? writes.length} catalog documents to ${config.projectId}/${config.firestoreDatabaseId}.`
  );
}

main().catch((err) => {
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
