import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * Retorna o esquema de cores atual do dispositivo.
 */
export function useColorScheme() {
  return useRNColorScheme() ?? 'light';
}