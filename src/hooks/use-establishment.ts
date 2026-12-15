import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import {
  getEstablishmentSettings,
} from '@/services/establishment-api';

import {
  DEFAULT_ESTABLISHMENT,
} from '@/types/establishment';

export function useEstablishment() {

  const [establishment, setEstablishment] =
    useState(DEFAULT_ESTABLISHMENT);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {

      let active = true;

      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setError('');

        try {

          const result =
            await getEstablishmentSettings();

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

  function refresh() {
    setReloadKey(value => value + 1);
  }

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

  const mapsUrl = establishment.address && establishment.city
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