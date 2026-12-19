import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PATIENT_LANGUAGES,
  getPatientCopy,
  isSupportedPatientLanguage,
  resolvePatientLanguage,
} from './patientTranslations';

test('resolvePatientLanguage honors saved code over browser locale', () => {
  assert.equal(resolvePatientLanguage('hi', 'en-US'), 'hi');
  assert.equal(resolvePatientLanguage('ta', 'kn-IN'), 'ta');
});

test('resolvePatientLanguage detects browser native language primary subtag', () => {
  assert.equal(resolvePatientLanguage(null, 'kn-IN'), 'kn');
  assert.equal(resolvePatientLanguage('', 'te-IN'), 'te');
  assert.equal(resolvePatientLanguage(undefined, 'es-ES'), 'es');
  assert.equal(resolvePatientLanguage(null, 'fr-FR'), 'en');
});

test('getPatientCopy returns native text and safely falls back to English for unspecified keys', () => {
  const hi = getPatientCopy('hi');
  assert.equal(hi.portalTitle, 'रोगी पोर्टल');
  assert.equal(hi.tabs.findHospitals, 'अस्पताल खोजें');

  const mr = getPatientCopy('mr');
  assert.equal(mr.portalTitle, 'रुग्ण पोर्टल');
  // Unspecified nested key safely falls back to English without undefined
  assert.equal(typeof mr.book.confirmButton, 'string');
  assert.ok(mr.book.confirmButton.length > 0);
});

test('all supported languages produce non-empty portalTitle and tab labels', () => {
  for (const lang of PATIENT_LANGUAGES) {
    assert.equal(isSupportedPatientLanguage(lang.code), true);
    const copy = getPatientCopy(lang.code);
    assert.ok(copy.portalTitle.length > 0);
    assert.ok(copy.tabs.overview.length > 0);
    assert.ok(copy.tabs.findHospitals.length > 0);
    assert.ok(copy.tabs.book.length > 0);
  }
});
