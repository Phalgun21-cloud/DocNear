import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Specialization } from '../types';

let cache: Specialization[] | null = null;

export function useSpecializations() {
  const [data, setData] = useState<Specialization[]>(cache ?? []);
  const [loading, setLoading] = useState(!cache);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cache) return;
    let active = true;
    supabase
      .from('specializations')
      .select('id, name, description')
      .order('name')
      .then(({ data: rows, error: err }) => {
        if (!active) return;
        if (err) {
          setError('Could not load specializations');
        } else {
          cache = rows ?? [];
          setData(cache);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { specializations: data, loading, error };
}
