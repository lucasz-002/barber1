import {
  useCallback,
  useRef,
  useState,
} from 'react';

import { useFocusEffect } from 'expo-router';

import {
  getEstablishmentSettings,
  getCachedEstablishmentSettings,
} from '@/services/establishment-api';

import {
  DEFAULT_ESTABLISHMENT,
} from '@/types/establishment';

export function useEstablishment() {

  const [establishment, setEstablishment] =
    useState(() =>
      getCachedEstablishmentSettings() ??
      DEFAULT_ESTABLISHMENT
    );

  const [loading, setLoading] =
    useState(() =>
      !getCachedEstablishmentSettings()
    );

  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  const forceRefreshRef = useRef(false);

  useFocusEffect(

    useCallback(() => {

      let active = true;

      void reloadKey;

      const timer = setTimeout(async () => {

        const forceRefresh =
          forceRefreshRef.current;

        forceRefreshRef.current = false;

        const cached =
          getCachedEstablishmentSettings();

        setError('');

        // Se o cache estiver válido,
        // não precisamos consultar o banco.

        if (cached && !forceRefresh) {

          if (active) {

            setEstablishment(cached);

            setLoading(false);

          }

          return;

        }

        setLoading(true);

        try {

          const result =
            await getEstablishmentSettings({
              forceRefresh,
            });

          if (active) {

            setEstablishment(result);

          }

        } catch {

          if (active) {

            setError(
              'Não foi possível carregar as informações.'
            );

          }

        } finally {

          if (active) {

            setLoading(false);

          }

        }

      }, 0);

      return () => {

        active = false;

        clearTimeout(timer);

      };

    }, [reloadKey])

  );

  const refresh = useCallback(() => {

    forceRefreshRef.current = true;

    setReloadKey(value => value + 1);

  }, []);

  const fullAddress = [

    establishment.address,
    establishment.city,
    establishment.state,
    establishment.postal_code,

  ].filter(Boolean).join(', ');

  const whatsappUrl = establishment.whatsapp
    ? `https://wa.me/${establishment.whatsapp}`
    : null;

  const instagramUrl = establishment.instagram
    ? `https://www.instagram.com/${establishment.instagram}/`
    : null;

  const phoneUrl = establishment.phone
    ? `tel:${establishment.phone.replace(/[^\d+]/g, '')}`
    : null;

  const mapsUrl =
    establishment.address && establishment.city
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`
      : null;

  return {

    establishment,

    loading,

    error,

    refresh,

    fullAddress,

    whatsappUrl,

    instagramUrl,

    phoneUrl,

    mapsUrl,

  };

}