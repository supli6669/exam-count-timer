import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { COLOR_PALETTES } from '../src/utils/themes.js';
import { validateBackupJSON } from '../src/utils/storage.js';
import { restoreBackup } from '../src/utils/backup.js';

const initializer = await readFile(new URL('../public/theme-init.js', import.meta.url), 'utf8');
const initialize = (storage, systemDark = false) => {
  const documentElement = { dataset: {}, style: {} };
  runInNewContext(initializer, {
    localStorage: storage,
    matchMedia: () => ({ matches: systemDark }),
    document: { documentElement },
  });
  return documentElement;
};

test('every palette survives backup restore and is applied before the app renders', () => {
  for (const { id } of COLOR_PALETTES) {
    const backup = { app_color_palette: id, app_global_theme: 'dark' };
    assert.equal(validateBackupJSON(backup).valid, true);
    const values = new Map();
    const storage = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    };
    restoreBackup(backup, storage);
    const root = initialize(storage);
    assert.equal(root.dataset.palette, id);
    assert.equal(root.dataset.theme, 'dark');
    assert.equal(root.style.colorScheme, 'dark');
  }
});

test('old preferences, unknown palettes and unavailable storage still start safely', () => {
  for (const value of [null, 'unknown', {}, []]) {
    if (value !== null) assert.equal(validateBackupJSON({ app_color_palette: value }).valid, false);
    const storage = { getItem: key => key === 'app_global_theme' ? 'system' : value };
    assert.equal(initialize(storage, true).dataset.palette, 'ink');
    assert.equal(initialize(storage, true).dataset.theme, 'dark');
    assert.equal(initialize(storage, false).dataset.theme, 'light');
  }
  assert.doesNotThrow(() => initialize({ getItem() { throw new Error('Storage blocked'); } }));
});
