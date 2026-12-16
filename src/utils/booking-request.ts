import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

type BookingScope = 'client' | 'admin';

interface BookingRequest {
  id: string;
  fingerprint: string;
}

interface BrowserLocks {
  request<T>(
    name: string,
    callback: () => Promise<T>
  ): Promise<T>;
}

const queues = new Map<string, Promise<void>>();

function storageKey(
  userId: string,
  scope: BookingScope
) {
  return `@barber:booking:${scope}:${userId}`;
}

async function withBookingLock<T>(
  key: string,
  operation: () => Promise<T>
): Promise<T> {

  if (Platform.OS === 'web') {
    const browser = globalThis as unknown as {
      navigator?: {
        locks?: BrowserLocks;
      };
    };

    const locks = browser.navigator?.locks;

    if (locks) {
      return locks.request(key, operation);
    }
  }

  const previous =
    queues.get(key) ?? Promise.resolve();

  let release!: () => void;

  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  const tail = previous.then(() => current);

  queues.set(key, tail);

  await previous;

  try {
    return await operation();
  } finally {
    release();

    if (queues.get(key) === tail) {
      queues.delete(key);
    }
  }
}

async function readStoredRequest(
  key: string
): Promise<BookingRequest | null> {

  const stored = await AsyncStorage.getItem(key);

  if (!stored) return null;

  const request = JSON.parse(stored) as
    Partial<BookingRequest> | null;

  if (
    !request ||
    typeof request.id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(request.id) ||
    typeof request.fingerprint !== 'string' ||
    !/^[0-9a-f]{64}$/i.test(request.fingerprint)
  ) {
    throw new Error(
      'A solicitação armazenada está inválida. ' +
      'Confira seus agendamentos antes de continuar.'
    );
  }

  return {
    id: request.id,
    fingerprint: request.fingerprint,
  };
}

export async function getBookingRequest(
  userId: string,
  scope: BookingScope,
  payload: object
): Promise<BookingRequest> {

  const key = storageKey(userId, scope);

  const fingerprint =
    await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      JSON.stringify(payload)
    );

  return withBookingLock(key, async () => {

    const previous = await readStoredRequest(key);

    if (previous) {

      if (previous.fingerprint === fingerprint) {
        return previous;
      }

      throw new Error(
        'Existe uma solicitação anterior pendente. ' +
        'Consulte ou descarte a solicitação antes de continuar.'
      );
    }

    const request: BookingRequest = {
      id: Crypto.randomUUID(),
      fingerprint,
    };

    await AsyncStorage.setItem(
      key,
      JSON.stringify(request)
    );

    return request;
  });
}

export async function readBookingRequest(
  userId: string,
  scope: BookingScope
): Promise<BookingRequest | null> {

  const key = storageKey(userId, scope);

  return withBookingLock(
    key,
    () => readStoredRequest(key)
  );
}

export async function clearBookingRequest(
  userId: string,
  scope: BookingScope,
  requestId: string
): Promise<void> {

  const key = storageKey(userId, scope);

  await withBookingLock(key, async () => {

    const current = await readStoredRequest(key);

    if (current?.id === requestId) {
      await AsyncStorage.removeItem(key);
    }
  });
}