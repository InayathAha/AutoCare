/**
 * @autocare/core-logic: code shared by every AutoCare client.
 * - types: TypeScript interfaces that mirror the backend DTOs
 * - api:   the HTTP client and one module per REST resource
 * - state: access levels and session helpers (no UI framework dependency)
 * - offline: offline-first task store, outbox and sync engine (storage supplied by the app)
 */
export * from './types';
export * from './api';
export * from './state';
export * from './offline';
