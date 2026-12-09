import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeShared } from '../src/lib/storage.js';

const demo = { id: 'demo', name: 'Circuit de démonstration', track: [], updatedAt: 5 };
const shared = { id: 'cA', name: 'Nouziers', track: [[1, 1]], updatedAt: 100 };

test('circuits partagés : ajout, mise à jour, version locale plus récente conservée', () => {
  // nouveau PC : ajouté
  const a = mergeShared([demo], [shared]);
  assert.deepEqual(a.map((c) => c.id), ['demo', 'cA']);
  // déjà à jour : liste inchangée (même référence)
  assert.equal(mergeShared(a, [shared]), a);
  // copie locale plus ancienne, autre identifiant, même nom : remplacée, identifiant local conservé
  const old = { id: 'cOld', name: 'nouziers ', track: [], updatedAt: 1 };
  const b = mergeShared([demo, old], [shared]);
  assert.equal(b.length, 2);
  assert.equal(b[1].id, 'cOld');
  assert.deepEqual(b[1].track, [[1, 1]]);
  // copie locale plus récente : gardée
  const newer = { ...shared, track: [[2, 2]], updatedAt: 200 };
  assert.equal(mergeShared([demo, newer], [shared])[1].updatedAt, 200);
});
