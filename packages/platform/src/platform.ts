import type { AppEventMap, Role } from '@procura/contracts';
import { createEventBus, type EventBus, type EventErrorHandler } from './event-bus.ts';
import { createEventLog, type EventLog } from './event-log.ts';
import { createFlagService, type FlagService } from './flags.ts';
import { createSessionService, type SessionService } from './session.ts';
import { createSafeStorage, getBrowserStorage, type KeyValueStorage } from './storage.ts';

/** Everything a feature module may rely on from its host. */
export interface Platform {
  readonly events: EventBus<AppEventMap>;
  readonly session: SessionService;
  readonly flags: FlagService;
  /** Recent cross-module events, for the admin event log. */
  readonly eventLog: EventLog;
}

export interface CreatePlatformOptions {
  /** Defaults to localStorage when available. Pass an in-memory storage in tests. */
  storage?: KeyValueStorage;
  defaultRole?: Role;
  onEventHandlerError?: EventErrorHandler;
}

export function createPlatform(options: CreatePlatformOptions = {}): Platform {
  const storage = createSafeStorage('storage' in options ? options.storage : getBrowserStorage());
  const events = createEventBus<AppEventMap>(
    options.onEventHandlerError ? { onHandlerError: options.onEventHandlerError } : {},
  );
  // Created first so it also records events emitted during start-up.
  const eventLog = createEventLog(events);
  const session = createSessionService({
    storage,
    events,
    ...(options.defaultRole ? { defaultRole: options.defaultRole } : {}),
  });
  const flags = createFlagService({ storage });

  return { events, session, flags, eventLog };
}
