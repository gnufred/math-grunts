import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Vector3 } from 'three';
import { releaseModel } from '../src/client/release-model.ts';
import { ENEMIES } from '../src/game/encounter.ts';
import { EXHIBITS } from '../src/junk-yard/catalog.ts';
import { inspectionParams, readInspection } from '../src/junk-yard/inspection.ts';
import { previewExhibit } from '../src/junk-yard/preview.ts';
import { BOSS_NAME_KEYS } from '../src/shared/boss-encounters.ts';
import { PILOTS } from '../src/shared/model.ts';

void test('the Junk Yard covers every pilot ship, encounter model, and boss', () => {
  const bossIds = Object.keys(BOSS_NAME_KEYS);
  const pilots = Object.keys(PILOTS);
  assert.deepEqual(EXHIBITS.filter(entry => entry.group === 'ships').map(entry => entry.id).sort(),
    pilots.sort());
  assert.deepEqual(EXHIBITS.filter(entry => entry.group === 'enemies').map(entry => entry.id).sort(),
    ['repo-clamp', ...Object.keys(ENEMIES).filter(kind => !bossIds.includes(kind))].sort());
  assert.deepEqual(EXHIBITS.filter(entry => entry.group === 'bosses').map(entry => entry.id).sort(),
    bossIds.sort());

  for (const exhibit of EXHIBITS) {
    const preview = previewExhibit(exhibit);
    for (const clip of exhibit.clips) {
      preview.draw(clip, 0, 0);
      preview.draw(clip, 1.4, 1 / 60);
      const size = new Box3().setFromObject(preview.body).getSize(new Vector3());
      assert.ok(size.toArray().every(value => Number.isFinite(value) && value > 0),
        `${exhibit.id} has invalid geometry for ${clip}`);
    }
    releaseModel(preview.rig);
  }
});

void test('old hull links keep the model and camera while editor settings are dropped', () => {
  const { exhibit, view } = readInspection(new URLSearchParams('pilot=molt&view=top&paint=123456&wire=1'));
  assert.equal(inspectionParams(exhibit.id, view, 'fr').toString(), 'model=molt&view=top&lang=fr');
  const direct = readInspection(new URLSearchParams('model=spider&view=rear'));
  assert.equal(direct.exhibit.id, 'spider');
  assert.equal(direct.view, 'rear');
  const repossession = readInspection(new URLSearchParams('model=flying-cat&view=front'));
  assert.equal(inspectionParams(repossession.exhibit.id, repossession.view, 'fr').toString(), 'model=repo-clamp&view=front&lang=fr');
  const formerSuit = readInspection(new URLSearchParams('model=general-suit&view=side'));
  assert.equal(inspectionParams(formerSuit.exhibit.id, formerSuit.view, 'en').toString(), 'model=general&view=side&lang=en');
  const invalid = readInspection(new URLSearchParams('model=missing&view=missing'));
  assert.equal(invalid.exhibit.id, 'vesper');
  assert.equal(invalid.view, 'quarter');
});
