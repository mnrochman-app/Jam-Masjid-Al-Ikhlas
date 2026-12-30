import { DEFAULT_MOSQUE_CONFIG } from '../data/defaultConfig';
import type { MosqueConfig } from '../types/mosque';
import { safeClone } from './formatters';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Menggabungkan konfigurasi yang dimuat dari LocalStorage / backup JSON / cloud
 * dengan skema default sehingga properti baru tetap aman tanpa crash.
 */
export function mergeWithDefaultConfig(raw: unknown): MosqueConfig {
  if (!isPlainObject(raw)) {
    return safeClone(DEFAULT_MOSQUE_CONFIG);
  }

  const base = safeClone(DEFAULT_MOSQUE_CONFIG);
  const identity = isPlainObject(raw.identity) ? raw.identity : {};
  const coordinates = isPlainObject(raw.coordinates) ? raw.coordinates : {};
  const offsets = isPlainObject(raw.offsets) ? raw.offsets : {};
  const durations = isPlainObject(raw.durations) ? raw.durations : {};
  const iqamahRaw = isPlainObject(durations.iqamahMinutes) ? durations.iqamahMinutes : {};
  const hijri = isPlainObject(raw.hijri) ? raw.hijri : {};
  const islamicEvents = isPlainObject(raw.islamicEvents) ? raw.islamicEvents : {};
  const fridayOfficers = isPlainObject(raw.fridayOfficers) ? raw.fridayOfficers : {};
  const display = isPlainObject(raw.display) ? raw.display : {};
  const override = isPlainObject(raw.override) ? raw.override : {};
  const sync = isPlainObject(raw.sync) ? raw.sync : {};
  const firebase = isPlainObject(sync.firebase) ? sync.firebase : {};
  const restApi = isPlainObject(sync.restApi) ? sync.restApi : {};

  return {
    schemaVersion:
      typeof raw.schemaVersion === 'number' ? raw.schemaVersion : base.schemaVersion,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    adminPin:
      typeof raw.adminPin === 'string' && /^\d{4,6}$/.test(raw.adminPin)
        ? raw.adminPin
        : base.adminPin,
    identity: {
      ...base.identity,
      ...(identity as Partial<MosqueConfig['identity']>),
      contacts: Array.isArray(identity.contacts)
        ? (identity.contacts as MosqueConfig['identity']['contacts']).filter(
            (c) =>
              c &&
              typeof c === 'object' &&
              typeof c.id === 'string' &&
              typeof c.name === 'string' &&
              typeof c.phone === 'string'
          )
        : base.identity.contacts,
    },
    coordinates: {
      ...base.coordinates,
      ...(coordinates as Partial<MosqueConfig['coordinates']>),
    },
    offsets: {
      ...base.offsets,
      ...(offsets as Partial<MosqueConfig['offsets']>),
    },
    durations: {
      ...base.durations,
      ...(durations as Partial<MosqueConfig['durations']>),
      iqamahMinutes: {
        ...base.durations.iqamahMinutes,
        ...(iqamahRaw as Partial<MosqueConfig['durations']['iqamahMinutes']>),
      },
    },
    hijri: {
      ...base.hijri,
      ...(hijri as Partial<MosqueConfig['hijri']>),
    },
    islamicEvents: {
      enabled:
        typeof islamicEvents.enabled === 'boolean'
          ? islamicEvents.enabled
          : base.islamicEvents.enabled,
      rotateSeconds:
        typeof islamicEvents.rotateSeconds === 'number'
          ? Math.max(4, Math.min(60, islamicEvents.rotateSeconds))
          : base.islamicEvents.rotateSeconds,
      items: Array.isArray(islamicEvents.items)
        ? (islamicEvents.items as MosqueConfig['islamicEvents']['items'])
        : base.islamicEvents.items,
    },
    fridayOfficers: {
      ...base.fridayOfficers,
      ...(fridayOfficers as Partial<MosqueConfig['fridayOfficers']>),
    },
    display: {
      ...base.display,
      ...(display as Partial<MosqueConfig['display']>),
    },
    override: {
      ...base.override,
      ...(override as Partial<MosqueConfig['override']>),
    },
    slides: Array.isArray(raw.slides) ? (raw.slides as MosqueConfig['slides']) : base.slides,
    ticker: Array.isArray(raw.ticker) ? (raw.ticker as MosqueConfig['ticker']) : base.ticker,
    sync: {
      provider:
        sync.provider === 'local' ||
        sync.provider === 'firebase-rtdb' ||
        sync.provider === 'rest-api' ||
        sync.provider === 'firestore'
          ? sync.provider
          : 'firestore',
      firebase: {
        ...base.sync.firebase,
        ...(firebase as Partial<MosqueConfig['sync']['firebase']>),
      },
      restApi: {
        ...base.sync.restApi,
        ...(restApi as Partial<MosqueConfig['sync']['restApi']>),
      },
    },
  };
}
