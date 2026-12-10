import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Vector3 } from 'three';
import { releaseModel } from '../src/client/release-model.ts';
import { ENEMIES } from '../src/game/encounter.ts';
import { EXHIBITS, exhibitsForLevel } from '../src/junk-yard/catalog.ts';
import type { ExhibitGroup } from '../src/junk-yard/catalog.ts';
import { inspectionParams, readInspection } from '../src/junk-yard/inspection.ts';
import { previewExhibit } from '../src/junk-yard/preview.ts';
import { BOSS_NAME_KEYS } from '../src/shared/boss-encounters.ts';
import type { CampaignLevelNumber } from '../src/shared/campaign.ts';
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

void test('the two campaign rosters include their enemies and bosses plus the shared fleet', () => {
  const ids = (level: CampaignLevelNumber, group: ExhibitGroup) =>
    exhibitsForLevel(level).filter(exhibit => exhibit.group === group).map(exhibit => exhibit.id).sort();
  assert.deepEqual(ids(1, 'enemies'), ['auditor', 'cutlet', 'goose', 'printer', 'repo-clamp']);
  assert.deepEqual(ids(2, 'enemies'), ['grok-drone', 'relay-skimmer', 'scrap-tug', 'sun-harvester']);
  assert.deepEqual(ids(1, 'bosses'), ['compound', 'moon', 'repo-tug', 'spider', 'warden']);
  assert.deepEqual(ids(2, 'bosses'), ['array-marshal', 'elon', 'gate-snake', 'number-nerd', 'recall-relay']);
  assert.deepEqual(ids(1, 'ships'), Object.keys(PILOTS).sort());
  assert.deepEqual(ids(2, 'ships'), ids(1, 'ships'));
  assert.deepEqual(ids(1, 'landmarks'), []);
  assert.deepEqual(ids(2, 'landmarks'), ['iss']);
});

void test('a filtered exhibit link keeps its model and camera and opens an available exhibit after a mismatch', () => {
  const direct = readInspection(new URLSearchParams('model=array-marshal&view=front&level=2'));
  assert.equal(direct.exhibit.id, 'array-marshal');
  assert.equal(direct.view, 'front');
  assert.equal(direct.level, 2);
  assert.equal(inspectionParams(direct.exhibit.id, direct.view, 'fr', direct.level).toString(),
    'model=array-marshal&view=front&level=2&lang=fr');

  const wrongLevel = readInspection(new URLSearchParams('model=array-marshal&view=rear&level=1'));
  assert.equal(wrongLevel.exhibit.id, 'warden');
  assert.equal(wrongLevel.view, 'rear');
  assert.equal(readInspection(new URLSearchParams('level=2')).exhibit.id, 'sun-harvester');
  assert.equal(readInspection(new URLSearchParams('level=3')).level, undefined);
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
